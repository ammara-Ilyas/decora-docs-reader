import React, { useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { DocumentBridge } from './services/DocumentBridge';

import { DocumentProvider, useDocuments } from './context/DocumentContext';
import { useHardwareBackButton } from './hooks/useHardwareBackButton';

import { HomeScreen } from './pages/HomeScreen';
import { WelcomeScreen } from './pages/WelcomeScreen';
import { CategoriesScreen } from './pages/CategoriesScreen';
import { RecentsScreen } from './pages/RecentsScreen';
import { FavoritesScreen } from './pages/FavoritesScreen';
import { SearchScreen } from './pages/SearchScreen';
import { DocumentViewerScreen } from './pages/DocumentViewerScreen';
import { SettingsScreen } from './pages/SettingsScreen';
import { AboutScreen } from './pages/AboutScreen';
import { PrivacyPolicyScreen } from './pages/PrivacyPolicyScreen';

import { BottomNavigation } from './components/BottomNavigation';
import { ActionMenu } from './components/ActionMenu';
import { RenameModal } from './components/RenameModal';
import { FileInfoModal } from './components/FileInfoModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast } from './components/Toast';
import { GlobalDragOverlay } from './components/GlobalDragOverlay';
import { AdsProvider } from './context/AdsContext';
import { AdsController } from './components/AdsController';

function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    hasOpenModal,
    closeAllModals,
    isExitModalOpen,
    setIsExitModalOpen,
    isDeleteModalOpen,
    activeDocument,
    deleteDocument,
    pendingViewerDocId,
    clearPendingViewer,
  } = useDocuments();

  // Auto-route to viewer if an incoming intent document was received
  useEffect(() => {
    if (pendingViewerDocId) {
      navigate(`/viewer/${pendingViewerDocId}`);
      clearPendingViewer();
    }
  }, [pendingViewerDocId, navigate, clearPendingViewer]);

  // Attach Android hardware back button handler
  useHardwareBackButton({
    hasOpenModal,
    closeAllModals,
    isExitModalOpen,
    setIsExitModalOpen,
  });

  // Determine whether to display the bottom navigation bar
  const hideBottomNavRoutes = [
    '/',
    '/welcome',
    '/search',
  ];
  const isViewer = location.pathname.startsWith('/viewer');
  const shouldShowBottomNav =
    !hideBottomNavRoutes.includes(location.pathname) && !isViewer;

  return (
    <div className={`app-surface min-h-screen flex flex-col font-sans text-slate-800 antialiased selection:bg-teal-200 ${shouldShowBottomNav ? 'app-with-navigation' : ''}`}>
      <AdsController />
      <Routes>
        <Route
          path="/"
          element={<WelcomeScreen />}
        />
        <Route path="/welcome" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<HomeScreen />} />
        <Route path="/categories" element={<Navigate to="/categories/all" replace />} />
        <Route path="/categories/:type" element={<CategoriesScreen />} />
        <Route path="/recents" element={<RecentsScreen />} />
        <Route path="/favorites" element={<FavoritesScreen />} />
        <Route path="/search" element={<SearchScreen />} />
        <Route path="/viewer/:id" element={<DocumentViewerScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="/settings/about" element={<AboutScreen />} />
        <Route path="/settings/privacy" element={<PrivacyPolicyScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Persistent Bottom Tab Navigation */}
      {shouldShowBottomNav && <BottomNavigation />}

      {/* Global Modals & Sheets */}
      <ActionMenu />
      <RenameModal />
      <FileInfoModal />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        onClose={closeAllModals}
        onConfirm={async () => {
          if (activeDocument) {
            try {
              const deleted = await deleteDocument(activeDocument.id);
              if (deleted && location.pathname === `/viewer/${activeDocument.id}`) {
                navigate('/home', { replace: true });
              }
            } catch (error) {
              console.error('Failed to delete document', error);
            }
          }
        }}
        title="Delete Document?"
        message={`Are you sure you want to remove "${activeDocument?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDestructive={true}
      />

      {/* Android Hardware Back Exit Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
        onConfirm={() => {
          try {
            CapacitorApp.exitApp();
          } catch (e) {
            console.info('CapacitorApp.exitApp failed, trying DocumentBridge.exitApp');
          }
          DocumentBridge.exitApp();
        }}
        title="Exit Application?"
        message="Are you sure you want to exit Decora Docs Reader?"
        confirmLabel="Exit"
        cancelLabel="Stay"
        isDestructive={false}
      />

      {/* Global Drag & Drop Overlay & Import Progress */}
      <GlobalDragOverlay />

      {/* Toast Notification */}
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <DocumentProvider>
      <AdsProvider><Router><AppLayout /></Router></AdsProvider>
    </DocumentProvider>
  );
}
