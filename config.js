/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🔧 RESTORE AI — KONFIGÜRASYON
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * API KEY AYARLAMA:
 * 
 * Yöntem 1 (Önerilen): .env dosyasını kullanın
 *   1. Proje klasöründeki .env dosyasını açın
 *   2. GEMINI_API_KEY=your_api_key_here satırını güncelleyin
 * 
 * Yöntem 2: Doğrudan bu dosyada tanımlayın
 *   1. Aşağıdaki API_KEY alanına anahtarınızı yazın
 * 
 * API KEY ALMA:
 * 1. https://aistudio.google.com/apikey adresine gidin
 * 2. "Create API Key" butonuna tıklayın
 * 3. Oluşturulan anahtarı kopyalayın
 */

// .env dosyasını oku (eğer varsa)
async function loadEnvFile() {
    try {
        const response = await fetch('.env');
        if (response.ok) {
            const text = await response.text();
            const lines = text.split('\n');
            const env = {};

            lines.forEach(line => {
                const trimmed = line.trim();
                if (trimmed && !trimmed.startsWith('#')) {
                    const [key, ...valueParts] = trimmed.split('=');
                    if (key && valueParts.length > 0) {
                        env[key.trim()] = valueParts.join('=').trim();
                    }
                }
            });

            return env;
        }
    } catch (e) {
        console.log('.env dosyası okunamadı, config.js değerlerini kullanıyorum.');
    }
    return {};
}

// Konfigürasyon objesi
const CONFIG = {
    // API key artık .env dosyasından okunuyor (güvenli sunucu modu)
    // server.js kullanarak sunucuyu başlatın
    API_KEY: '',

    // Model: Nano Banana (gemini-2.5-flash-image)
    MODEL: 'gemini-2.5-flash-image',

    // API Endpoint
    API_URL: 'https://generativelanguage.googleapis.com/v1beta/models',

    // Görsel Ayarları
    MAX_IMAGE_SIZE: 4 * 1024 * 1024, // 4MB
    SUPPORTED_FORMATS: ['image/jpeg', 'image/png', 'image/webp'],

    // Restorasyon Prompt'u
    RESTORATION_PROMPT: `Bu fotoğrafta yıkılmış, harap olmuş veya hasarlı bir tarihi yapı/nesne/diyar görüyorsun.

GÖREV: Bu yapının yıkılmadan, harap olmadan önceki orijinal, sağlam halini göster.

KURALLAR:
1. Yapının mimari stilini ve dönemini koru
2. Eksik parçaları dönemine uygun şekilde tamamla
3. Renkleri ve dokuları yapının orijinal haline uygun seç
4. Çevreyi ve atmosferi tarihi döneme uygun yansıt
5. Gerçekçi ve inandırıcı bir restorasyon yap

Sadece restore edilmiş görseli üret, metin ekleme.`,

    // Ek Prompt Şablonları (opsiyonel kullanım için)
    PROMPT_TEMPLATES: {
        ottoman: 'Osmanlı dönemi mimari özelliklerini vurgula.',
        ancient: 'Antik dönem detaylarını ve sütun stillerini koru.',
        medieval: 'Ortaçağ kalesi/şatosu özelliklerini yansıt.',
        default: ''
    }
};

// .env'den API key'i yükle ve CONFIG'e ekle
(async function initConfig() {
    const env = await loadEnvFile();

    // .env'deki GEMINI_API_KEY varsa kullan
    if (env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'your_api_key_here') {
        CONFIG.API_KEY = env.GEMINI_API_KEY;
        console.log('✅ API Key .env dosyasından yüklendi.');
    } else if (!CONFIG.API_KEY) {
        console.warn('⚠️ API Key bulunamadı!');
        console.log('📝 .env dosyasını açın ve GEMINI_API_KEY değerini güncelleyin.');
        console.log('🔗 API Key almak için: https://aistudio.google.com/apikey');
    }

    // Konfigürasyonu global yap
    window.RESTORE_CONFIG = CONFIG;

    // Config yüklendiğini bildir
    window.dispatchEvent(new Event('configLoaded'));
})();

// Konfigürasyonu hemen global yap (async yüklenmeden önce de erişilebilir olsun)
window.RESTORE_CONFIG = CONFIG;
