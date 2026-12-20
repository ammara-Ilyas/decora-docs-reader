import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { DocumentBridge } from '../services/DocumentBridge';

/**
 * Handles Android Hardware Back Button integration via Capacitor plugins.
 * 
 * Hierarchy:
 * 1. Dismiss any open bottom sheet / modal / dialog
 * 2. On root Home/Welcome screen, open Exit Confirmation Dialog (or exit if already open)
 * 3. On top-level tabs (Categories, Recents, Favorites), navigate back to Home (/home)
 * 4. On sub-screens (Viewer, Editor, Search), navigate back in router history
 */
export function useHardwareBackButton({
  hasOpenModal,
  closeAllModals,
  isExitModalOpen,
  setIsExitModalOpen,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  // Use refs to avoid stale closure values inside native listener callbacks
  const stateRef = useRef({
    hasOpenModal,
    closeAllModals,
    isExitModalOpen,
    setIsExitModalOpen,
    pathname: location.pathname,
  });

  useEffect(() => {
    stateRef.current = {
      hasOpenModal,
      closeAllModals,
      isExitModalOpen,
      setIsExitModalOpen,
      pathname: location.pathname,
    };
  }, [hasOpenModal, closeAllModals, isExitModalOpen, setIsExitModalOpen, location.pathname]);

  useEffect(() => {
    let capAppListener = null;
    let docBridgeListener = null;
    let lastHandledTimestamp = 0;

    const handleBackButtonEvent = () => {
      const now = Date.now();
      // Debounce rapid back presses (within 250ms)
      if (now - lastHandledTimestamp < 250) {
        return;
      }
      lastHandledTimestamp = now;

      const {
        hasOpenModal: currentHasModal,
        closeAllModals: currentCloseModals,
        isExitModalOpen: currentIsExitOpen,
        setIsExitModalOpen: currentSetExitOpen,
        pathname,
      } = stateRef.current;

      console.info('Hardware Back Button pressed at:', pathname);

      // 1. If any modal / action sheet / confirm dialog is open, close it first
      if (currentHasModal) {
        currentCloseModals();
        return;
      }

      // 2. If exit confirmation dialog is already displayed, confirm exit
      if (currentIsExitOpen) {
        try {
          CapacitorApp.exitApp();
        } catch {
          DocumentBridge.exitApp();
        }
        return;
      }

      // 3. Root Screens: /home, /, or /welcome
      const isRootScreen =
        pathname === '/home' ||
        pathname === '/' ||
        pathname === '' ||
        pathname === '/welcome';

      if (isRootScreen) {
        currentSetExitOpen(true);
        return;
      }

      // 4. Main tabs and Settings root -> navigate to Home
      const isMainTabOrSettings =
        pathname.startsWith('/categories') ||
        pathname === '/recents' ||
        pathname === '/favorites' ||
        pathname === '/settings';

      if (isMainTabOrSettings) {
        navigate('/home');
        return;
      }

      // 5. Settings subpages (About, Privacy) -> navigate back to Settings
      if (pathname.startsWith('/settings/')) {
        navigate('/settings');
        return;
      }

      // 6. Any other nested screen (Viewer, Search) -> go back in router history
      navigate(-1);
    };

    // Attach listener via Capacitor App plugin
    const setupListeners = async () => {
      try {
        capAppListener = await CapacitorApp.addListener('backButton', handleBackButtonEvent);
      } catch (err) {
        console.info('CapacitorApp backButton listener not available.');
      }

      try {
        docBridgeListener = await DocumentBridge.addListener('hardwareBackButton', handleBackButtonEvent);
      } catch (err) {
        console.info('DocumentBridge hardwareBackButton listener not available.');
      }
    };

    setupListeners();

    // Browser development keyboard fallback: Escape key acts as Android Back button
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleBackButtonEvent();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (capAppListener && typeof capAppListener.remove === 'function') {
        capAppListener.remove();
      }
      if (docBridgeListener && typeof docBridgeListener.remove === 'function') {
        docBridgeListener.remove();
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate]);
}
