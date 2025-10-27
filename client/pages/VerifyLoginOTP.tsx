import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/Axios';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore.ts';
import { useTranslation } from 'react-i18next';
import LanguageSelector from '../components/LanguageSelector';

interface LocationState {
	userId: number;
	method: number; // 1 = email, 2 = authenticator
	email?: string;
}

const VerifyLoginOTP = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const location = useLocation();
	const state = location.state as LocationState;
	const { dispatch, setPersist } = useAuth();
	const setUser = useStore((state) => state.setUser);

	const [code, setCode] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [expiryTime, setExpiryTime] = useState<number>(Date.now() + 5 * 60 * 1000);
	const [timeRemaining, setTimeRemaining] = useState<number>(5 * 60);

	// Redirect if no state provided
	useEffect(() => {
		if (!state || !state.userId || !state.method) {
			toast.error(t('auth.verificationFailed'));
			navigate('/login');
		}
	}, [state, navigate, t]);

	// Countdown timer (only for email method)
	useEffect(() => {
		if (state?.method !== 1) return; // Only for email method

		const interval = setInterval(() => {
			const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
			setTimeRemaining(remaining);
		}, 1000);

		return () => clearInterval(interval);
	}, [expiryTime, state?.method]);

	const formatTime = (seconds: number): string => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	};

	const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value.replace(/\D/g, '').slice(0, 6);
		setCode(value);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (code.length !== 6) {
			toast.error(t('auth.invalidCode'));
			return;
		}

		setIsSubmitting(true);

		try {
			const response = await api.post('/2fa/verify-login-otp', {
				userId: state.userId,
				code
			});

			toast.success(t('auth.loginSuccessful'), {
				style: {
					background: '#1f2937',
					color: '#f9fafb',
					border: '1px solid #10b981',
					fontWeight: '600',
				},
				iconTheme: {
					primary: '#10b981',
					secondary: '#1f2937',
				},
				duration: 3000,
			});
			
			// Store persist preference
			localStorage.setItem("persist", JSON.stringify(true));
			setPersist(true);
			
			// Dispatch login success with full user data
			dispatch({ type: "Success_Login", payload: response.data });
			setUser(response.data.user);
			
			// Navigate to home
			navigate('/home');
		} catch (error: any) {
			if (error.response?.status === 401) {
				toast.error(t('auth.invalidOrExpired'));
			} else if (error.response?.data?.error) {
				toast.error(error.response.data.error);
			} else {
				toast.error(t('auth.verificationFailed'));
			}
			setCode('');
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleResend = async () => {
		if (state.method !== 1) return; // Only for email method

		try {
			await api.post('/2fa/resend-login-otp', {
				userId: state.userId
			});

			toast.success(t('auth.codeSent'));
			setExpiryTime(Date.now() + 5 * 60 * 1000);
			setCode('');
		} catch (error: any) {
			if (error.response?.data?.error) {
				toast.error(error.response.data.error);
			} else {
				toast.error(t('auth.resendFailed'));
			}
		}
	};

	if (!state) return null;

	return (
		<div className="min-h-screen bg-black flex items-center justify-center px-4">
			{/* Language Selector - Fixed Top Right */}
			<div className="fixed top-4 right-4 z-50">
				<LanguageSelector />
			</div>

			<div className="w-full max-w-md">
				<div className="bg-neutral-900 border border-neutral-800 rounded-lg p-8">
					<h1 className="text-3xl font-bold text-yellow-400 mb-2">{t('auth.twoFactorAuth')}</h1>
					<p className="text-neutral-400 mb-6">
						{state.method === 1 
							? t('auth.enterCodeEmail')
							: t('auth.enterCodeApp')}
					</p>

					<form onSubmit={handleSubmit} className="space-y-6">
						<div>
							<label htmlFor="code" className="block text-sm font-medium text-neutral-200 mb-2">
								{t('auth.verificationCodeLabel')}
							</label>
							<input
								type="text"
								id="code"
								inputMode="numeric"
								pattern="[0-9]*"
								value={code}
								onChange={handleCodeChange}
								placeholder="000000"
								className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white text-center text-2xl tracking-widest focus:outline-none focus:border-yellow-400 transition-colors"
								autoComplete="one-time-code"
								autoFocus
								maxLength={6}
							/>
						</div>

						{state.method === 1 && (
							<div className="text-center">
								{timeRemaining > 0 ? (
									<p className={`text-sm ${timeRemaining <= 60 ? 'text-red-400' : 'text-yellow-400'}`}>
										{t('auth.codeExpires')} {formatTime(timeRemaining)}
									</p>
								) : (
									<p className="text-sm text-red-400">{t('auth.codeExpired')}</p>
								)}
							</div>
						)}

						<button
							type="submit"
							disabled={isSubmitting || code.length !== 6}
							className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{isSubmitting ? t('auth.verifying') : t('auth.verifyAndLogin')}
						</button>

						{state.method === 1 && (
							<button
								type="button"
								onClick={handleResend}
								disabled={timeRemaining > 240} // 4 minutes remaining (60 second cooldown)
								className="w-full text-yellow-400 hover:text-yellow-300 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
							>
								{timeRemaining > 240 ? t('auth.resendAvailableSoon') : t('auth.resendCode')}
							</button>
						)}
					</form>

					<div className="mt-6 text-center">
						<button
							onClick={() => navigate('/login')}
							className="text-neutral-400 hover:text-neutral-200 text-sm transition-colors"
						>
							{t('auth.backToLogin')}
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};

export default VerifyLoginOTP;
