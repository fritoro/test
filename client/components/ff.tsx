import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export const AvatarUpload = () => {
  const { t } = useTranslation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, GIF, or WebP)');
      return;
    }

    // Validate file size (e.g., max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setError('File size must be less than 5MB');
      return;
    }

    setSelectedFile(file);
    setError(null);

    // Creates a reader to access file contents
    const reader = new FileReader();
    // Runs when file is done reading
    reader.onloadend = () => {
      // Stores preview to show it in UI
      setPreview(reader.result as string);
    };
    // Converts the file to Base64 for preview
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const apiUrl = import.meta.env.VITE_API_URL;
      const response = await fetch(`${apiUrl}/upload-avatar`, {
        method: 'POST',
        headers: {
          // Include auth token if needed
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData, // Don't set Content-Type header, browser will set it with boundary
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }

      const data = await response.json();
      setSuccess('Avatar uploaded successfully!');
      console.log('Upload response:', data);
      
      // Reset after success
      // setSelectedFile(null);
      // setPreview(null);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload avatar');
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Upload Avatar</h2>
      
      {/* File Input */}
      <div className="mb-4">
        <label 
          htmlFor="avatar-input"
          className="block w-full px-4 py-2 bg-blue-500 text-white text-center rounded cursor-pointer hover:bg-blue-600 transition"
        >
          Choose Avatar
        </label>
        <input
          id="avatar-input"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Preview */}
      {preview && (
        <div className="mb-4">
          <img 
            src={preview} 
            alt="Avatar preview" 
            className="w-32 h-32 rounded-full object-cover mx-auto border-4 border-gray-300"
          />
          <p className="text-center text-sm text-gray-600 mt-2">
            {selectedFile?.name}
          </p>
        </div>
      )}

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={!selectedFile || uploading}
        className="w-full px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
      >
        {uploading ? t('settings.uploading') : t('settings.uploadAvatar')}
      </button>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="mt-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
          {success}
        </div>
      )}
    </div>
  );
};