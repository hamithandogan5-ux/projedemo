/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🤖 RESTORE AI — GEMİNİ API WRAPPER (GÜVENLİ SUNUCU MODU)
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * API key sunucu tarafında tutulur, frontend'e gönderilmez.
 */

class RestoreAPI {
    constructor() {
        this.useProxy = true; // Güvenli sunucu modunu kullan
    }

    /**
     * API Key kontrolü (sunucu tarafında)
     */
    async hasApiKey() {
        if (this.useProxy) {
            try {
                const response = await fetch('/api/config');
                const data = await response.json();
                return data.hasApiKey;
            } catch {
                return false;
            }
        }
        return false;
    }

    /**
     * Görseli base64'e çevir
     */
    async imageToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                // data:image/jpeg;base64, kısmını çıkar
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * Görseli boyutlandır (gerekirse)
     */
    async resizeImage(file, maxSize = 2048) {
        return new Promise((resolve) => {
            const img = new Image();
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            img.onload = () => {
                let { width, height } = img;

                // Boyut kontrolü
                if (width > maxSize || height > maxSize) {
                    if (width > height) {
                        height = (height / width) * maxSize;
                        width = maxSize;
                    } else {
                        width = (width / height) * maxSize;
                        height = maxSize;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    resolve(new File([blob], file.name, { type: 'image/jpeg' }));
                }, 'image/jpeg', 0.9);
            };

            img.src = URL.createObjectURL(file);
        });
    }

    /**
     * Ana restorasyon fonksiyonu
     */
    async restoreImage(imageFile, additionalPrompt = '') {
        // Dosya kontrolü
        if (!imageFile) {
            throw new Error('NO_IMAGE');
        }

        // Format kontrolü
        const supportedFormats = ['image/jpeg', 'image/png', 'image/webp'];
        if (!supportedFormats.includes(imageFile.type)) {
            throw new Error('UNSUPPORTED_FORMAT');
        }

        // Boyut kontrolü ve gerekirse resize
        let processedFile = imageFile;
        const maxSize = 4 * 1024 * 1024; // 4MB
        if (imageFile.size > maxSize) {
            processedFile = await this.resizeImage(imageFile);
        }

        // Base64'e çevir
        const base64Image = await this.imageToBase64(processedFile);

        // MIME type belirle
        const mimeType = processedFile.type || 'image/jpeg';

        try {
            // Güvenli sunucuya istek at
            const response = await fetch('/api/restore', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    imageBase64: base64Image,
                    mimeType: mimeType,
                    additionalPrompt: additionalPrompt
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('API Error:', errorData);

                if (errorData.error === 'API_KEY_MISSING') {
                    throw new Error('API_KEY_MISSING');
                } else if (response.status === 400) {
                    throw new Error('INVALID_REQUEST');
                } else if (response.status === 403) {
                    throw new Error('API_KEY_INVALID');
                } else if (response.status === 429) {
                    throw new Error('RATE_LIMITED');
                } else if (response.status === 500) {
                    throw new Error('SERVER_ERROR');
                }

                throw new Error('API_ERROR');
            }

            const data = await response.json();

            // Yanıtı işle
            if (!data.candidates || data.candidates.length === 0) {
                throw new Error('NO_RESPONSE');
            }

            const candidate = data.candidates[0];

            // Parts içinde image ara
            if (candidate.content && candidate.content.parts) {
                for (const part of candidate.content.parts) {
                    if (part.inlineData && part.inlineData.data) {
                        // Base64 görsel bulundu
                        const resultMimeType = part.inlineData.mimeType || 'image/png';
                        const resultBase64 = part.inlineData.data;

                        return {
                            success: true,
                            image: `data:${resultMimeType};base64,${resultBase64}`,
                            mimeType: resultMimeType
                        };
                    }
                }
            }

            // Görsel bulunamadı, metin yanıtı olabilir
            const textPart = candidate.content?.parts?.find(p => p.text);
            if (textPart) {
                console.log('API Text Response:', textPart.text);
            }

            throw new Error('NO_IMAGE_IN_RESPONSE');

        } catch (error) {
            console.error('Restore API Error:', error);
            throw error;
        }
    }

    /**
     * Hata mesajlarını kullanıcı dostu hale getir
     */
    getErrorMessage(error) {
        const messages = {
            'API_KEY_MISSING': 'API anahtarı bulunamadı. Lütfen .env dosyasına GEMINI_API_KEY ekleyin.',
            'API_KEY_INVALID': 'API anahtarı geçersiz. Lütfen doğru anahtarı kullandığınızdan emin olun.',
            'NO_IMAGE': 'Görsel bulunamadı. Lütfen bir görsel yükleyin.',
            'UNSUPPORTED_FORMAT': 'Desteklenmeyen görsel formatı. JPG, PNG veya WEBP kullanın.',
            'INVALID_REQUEST': 'Geçersiz istek. Görsel boyutu veya içeriği uygun olmayabilir.',
            'RATE_LIMITED': 'Çok fazla istek. Lütfen biraz bekleyip tekrar deneyin.',
            'SERVER_ERROR': 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.',
            'NO_RESPONSE': 'API yanıt vermedi. Lütfen tekrar deneyin.',
            'NO_IMAGE_IN_RESPONSE': 'Restorasyon görseli üretilemedi. Farklı bir görsel deneyin.',
            'API_ERROR': 'API hatası oluştu. Lütfen tekrar deneyin.'
        };

        return messages[error.message] || 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
    }
}

// Global instance
window.restoreAPI = new RestoreAPI();
