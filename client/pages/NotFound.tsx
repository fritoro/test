import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { state } = useAuth();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  const handleGoHome = () => {
    // Navigate to home if logged in, otherwise to landing page
    navigate(state.user?.accessToken ? "/home" : "/");
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center transition-all duration-700"
      style={{
        background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 100%)'
      }}
    >
      <div className="text-center max-w-md mx-auto px-6">
        <div className="mb-8">
          <h1 
            className="text-8xl font-bold mb-4"
            style={{ 
              color: '#FFC107',
              textShadow: '0 0 30px rgba(255, 193, 7, 0.5)'
            }}
          >
            404
          </h1>
          <h2 
            className="text-2xl font-semibold mb-4"
            style={{ color: '#FFFF00' }}
          >
            {t('errors.pageNotFound', 'Page Not Found')}
          </h2>
          <p 
            className="text-lg mb-8 opacity-80"
            style={{ color: '#FFC107' }}
          >
            {t('errors.pageNotFoundDescription', 'The page you are looking for does not exist.')}
          </p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handleGoHome}
            className="w-full py-3 px-6 rounded-lg font-semibold text-lg transition-all duration-200 hover:scale-105"
            style={{
              backgroundColor: '#FFC107',
              color: '#000000',
              boxShadow: '0 0 20px rgba(255, 193, 7, 0.3)'
            }}
          >
            {t('navigation.returnHome', 'Return to Home')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
