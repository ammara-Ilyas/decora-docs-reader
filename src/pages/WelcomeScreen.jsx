import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
} from 'lucide-react';
import { useDocuments } from '../context/DocumentContext';
import onboardingImage from '../assets/onboarding-reader-transparent.png';

export function WelcomeScreen() {
  const navigate = useNavigate();
  const { completeWelcome } = useDocuments();

  const handleGetStarted = () => {
    completeWelcome();
    navigate('/home', { replace: true });
  };

  return (
    <main className="onboarding-shell">
      <section className="onboarding-card" aria-labelledby="welcome-title">
        <header className="intro-copy">
          <h1 id="welcome-title">PDF Reader, Read<br />All Docs</h1>
          <p><span className="intro-arrow">↘</span>Read, manage &amp; organize all your PDFs<br />easily in one place.</p>
        </header>

        <div className="visual-stage" aria-hidden="true">
          <img className="reader-image" src={onboardingImage} alt="" />
        </div>

        <button type="button" className="start-button" onClick={handleGetStarted}>
          Get Started <ArrowRight size={15} />
        </button>
      </section>
    </main>
  );
}
