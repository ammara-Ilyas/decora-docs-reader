import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDocuments } from '../context/DocumentContext';
import { DocoraLogo } from '../components/DocoraLogo';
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
      <section className="onboarding-card welcome-float" aria-labelledby="welcome-title">
        <header className="intro-copy">
          <div className="welcome-brand-mark">
            <DocoraLogo size={48} className="welcome-logo-svg" />
          </div>

          <h1 id="welcome-title" className="welcome-heading">
            Welcome to <span className="welcome-brand-name">Docora</span>
          </h1>

          <div className="welcome-accent-bar" aria-hidden="true" />

          <p className="welcome-subheading">All Your Documents, One Place</p>

          <p className="welcome-description">
            Read, manage &amp; organize all your documents easily in one place.
          </p>
        </header>

        <div className="visual-stage" aria-hidden="true">
          <img className="reader-image" src={onboardingImage} alt="" />
        </div>

        <footer className="welcome-footer">
          <button type="button" className="start-button" onClick={handleGetStarted}>
            <span>Get Started</span>
            <ArrowRight size={17} strokeWidth={2.4} />
          </button>
          <p className="welcome-company">by Apexora Technologies</p>
        </footer>
      </section>
    </main>
  );
}
