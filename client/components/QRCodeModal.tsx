import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/Axios';
import { useTranslation } from 'react-i18next';

interface QRCodeModalProps {
	isOpen: boolean;
	onClose: () => void;
	userId: number;
	qrCode: string;
	secret: string;
	accessToken: string;
	onSuccess: () => void;
}

const QRCodeModal: React.FC<QRCodeModalProps> = ({ 
	isOpen, 
	onClose, 
	userId, 
	qrCode, 
	secret,
	accessToken,
	onSuccess 
}) => {
	const { t } = useTranslation();
	const [token, setToken] = useState('');
	const [isVerifying, setIsVerifying] = useState(false);

	if (!isOpen) return null;

	const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value.replace(/\D/g, '').slice(0, 6);
		setToken(value);
	};

	const handleVerify = async () => {
		if (token.length !== 6) {
			toast.error(t('auth.invalidCode'), {
				style: {
					background: '#1f2937',
					color: '#f9fafb',
					border: '1px solid #ef4444',
					fontWeight: '600',
				},
				iconTheme: {
					primary: '#ef4444',
					secondary: '#1f2937',
				},
				duration: 3000,
			});
			return;
		}

		setIsVerifying(true);

		try {
			await api.post('/2fa/verify-authenticator', 
				{
					token,
					secret
				},
				{
					headers: {
						Authorization: `Bearer ${accessToken}`
					}
				}
			);

			toast.success(t('auth.authenticatorEnabled'), {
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

			onSuccess();
			onClose();
		} catch (error: any) {
			toast.error(error.response?.data?.error || t('auth.invalidCodeTryAgain'), {
				style: {
					background: '#1f2937',
					color: '#f9fafb',
					border: '1px solid #ef4444',
					fontWeight: '600',
				},
				iconTheme: {
					primary: '#ef4444',
					secondary: '#1f2937',
				},
				duration: 3000,
			});
			setToken('');
		} finally {
			setIsVerifying(false);
		}
	};

	return (
		<div 
			className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center"
			onClick={onClose}
		>
			<div 
				className="bg-neutral-900 border border-neutral-800 rounded-lg p-8 max-w-md w-full mx-4"
				onClick={(e) => e.stopPropagation()}
			>
				<h2 className="text-2xl font-bold text-yellow-400 mb-4">
					{t('auth.setupAuthenticator')}
				</h2>
				
				<p className="text-neutral-300 mb-4 text-sm">
					{t('auth.scanQRCode')}
				</p>

				<div className="bg-white p-4 rounded-lg mb-4 flex justify-center">
					<img 
						src={qrCode} 
						alt="QR Code" 
						className="w-64 h-64"
					/>
				</div>

				<p className="text-neutral-400 text-xs mb-4 text-center break-all">
					{t('auth.manualEntry')} <span className="text-yellow-400 font-mono">{secret}</span>
				</p>

				<div className="mb-6">
					<label className="block text-sm font-medium text-neutral-200 mb-2">
						{t('auth.enterCodeFromApp')}
					</label>
					<input
						type="text"
						inputMode="numeric"
						pattern="[0-9]*"
						value={token}
						onChange={handleTokenChange}
						placeholder="000000"
						className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white text-center text-2xl tracking-widest focus:outline-none focus:border-yellow-400 transition-colors"
						autoFocus
						maxLength={6}
					/>
				</div>

				<div className="flex gap-3">
					<button
						onClick={onClose}
						className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
					>
						{t('auth.cancel')}
					</button>
					<button
						onClick={handleVerify}
						disabled={isVerifying || token.length !== 6}
						className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{isVerifying ? t('auth.verifying') : t('auth.verifyAndEnable')}
					</button>
				</div>
			</div>
		</div>
	);
};

export default QRCodeModal;
