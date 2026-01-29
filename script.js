/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🎨 RESTORE AI — ANA UYGULAMA SCRIPT'İ
 * ═══════════════════════════════════════════════════════════════════════════
 */

document.addEventListener('DOMContentLoaded', () => {
    // ─────────────────────────────────────────────────────────────────────────
    // § ELEMENT SEÇİCİLER
    // ─────────────────────────────────────────────────────────────────────────
    const elements = {
        // Views
        uploadView: document.getElementById('upload-view'),
        processingView: document.getElementById('processing-view'),
        resultView: document.getElementById('result-view'),
        errorView: document.getElementById('error-view'),

        // Upload
        uploadPrompt: document.getElementById('upload-prompt'),
        fileReady: document.getElementById('file-ready'),
        fileInput: document.getElementById('file-input'),
        previewImage: document.getElementById('preview-image'),
        fileName: document.getElementById('file-name'),
        transformBtn: document.getElementById('transform-btn'),
        changeFileBtn: document.getElementById('change-file-btn'),

        // Processing
        scannerPreview: document.getElementById('scanner-preview'),

        // Result
        comparisonSlider: document.getElementById('comparison-slider'),
        afterWrapper: document.getElementById('after-wrapper'),
        sliderHandle: document.getElementById('slider-handle'),
        imgBefore: document.getElementById('img-before'),
        imgAfter: document.getElementById('img-after'),
        downloadBtn: document.getElementById('download-btn'),
        newUploadBtn: document.getElementById('new-upload-btn'),
        formatOptions: document.querySelectorAll('.format-option'),

        // Error
        errorMessage: document.getElementById('error-message'),
        retryBtn: document.getElementById('retry-btn')
    };

    // Sayfa kontrolü
    if (!elements.uploadView) return;

    // ─────────────────────────────────────────────────────────────────────────
    // § DURUM YÖNETİMİ
    // ─────────────────────────────────────────────────────────────────────────
    const state = {
        currentFile: null,
        originalImageSrc: null,
        restoredImageSrc: null,
        selectedFormat: 'png',
        isDragging: false
    };

    // ─────────────────────────────────────────────────────────────────────────
    // § VIEW GEÇİŞLERİ
    // ─────────────────────────────────────────────────────────────────────────
    function showView(viewName) {
        const views = ['uploadView', 'processingView', 'resultView', 'errorView'];

        views.forEach(view => {
            if (elements[view]) {
                elements[view].classList.toggle('hidden', view !== viewName);
            }
        });
    }

    function resetUploadUI() {
        elements.uploadPrompt.classList.remove('hidden');
        elements.fileReady.classList.add('hidden');
        state.currentFile = null;
        state.originalImageSrc = null;
        elements.fileInput.value = '';
    }

    // ─────────────────────────────────────────────────────────────────────────
    // § DOSYA İŞLEMLERİ
    // ─────────────────────────────────────────────────────────────────────────
    function handleFile(file) {
        // Tip kontrolü
        const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!supportedTypes.includes(file.type)) {
            alert('Lütfen JPG, PNG veya WEBP formatında bir görsel yükleyin.');
            return;
        }

        // Boyut kontrolü (10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert('Görsel boyutu 10MB\'dan küçük olmalıdır.');
            return;
        }

        state.currentFile = file;

        // Önizleme göster
        const reader = new FileReader();
        reader.onload = (e) => {
            state.originalImageSrc = e.target.result;
            elements.previewImage.src = state.originalImageSrc;
            elements.fileName.textContent = file.name;

            // UI güncelle
            elements.uploadPrompt.classList.add('hidden');
            elements.fileReady.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // § UPLOAD EVENT'LERİ
    // ─────────────────────────────────────────────────────────────────────────

    // Tıklama ile yükleme
    elements.uploadView.addEventListener('click', (e) => {
        // Transform veya change butonuna tıklanmadıysa
        if (!e.target.closest('button')) {
            elements.fileInput.click();
        }
    });

    // Dosya seçildiğinde
    elements.fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Farklı dosya seç
    if (elements.changeFileBtn) {
        elements.changeFileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            elements.fileInput.click();
        });
    }

    // Drag & Drop
    elements.uploadView.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.uploadView.classList.add('drag-over');
    });

    elements.uploadView.addEventListener('dragleave', (e) => {
        e.preventDefault();
        elements.uploadView.classList.remove('drag-over');
    });

    elements.uploadView.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.uploadView.classList.remove('drag-over');

        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // § RESTORASYON İŞLEMİ
    // ─────────────────────────────────────────────────────────────────────────
    async function startRestoration() {
        if (!state.currentFile) return;

        // Processing view'a geç
        elements.scannerPreview.src = state.originalImageSrc;
        showView('processingView');

        try {
            // API çağrısı
            const result = await window.restoreAPI.restoreImage(state.currentFile);

            if (result.success) {
                state.restoredImageSrc = result.image;
                showResult();
            } else {
                throw new Error('RESTORATION_FAILED');
            }

        } catch (error) {
            console.error('Restoration error:', error);
            showError(error);
        }
    }

    function showResult() {
        // Görselleri ayarla
        elements.imgBefore.src = state.originalImageSrc;
        elements.imgAfter.src = state.restoredImageSrc;

        // Slider'ı %50'de başlat (clip-path ile)
        elements.afterWrapper.style.clipPath = 'inset(0 50% 0 0)';
        elements.sliderHandle.style.left = '50%';

        // Result view'a geç
        showView('resultView');
    }

    function showError(error) {
        const message = window.restoreAPI
            ? window.restoreAPI.getErrorMessage(error)
            : 'Bir hata oluştu. Lütfen tekrar deneyin.';

        elements.errorMessage.textContent = message;
        showView('errorView');
    }

    // Transform butonu
    elements.transformBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        startRestoration();
    });

    // ─────────────────────────────────────────────────────────────────────────
    // § KARŞILAŞTIRMA SLIDER'I
    // ─────────────────────────────────────────────────────────────────────────
    let isSliding = false;

    function updateSlider(percentage) {
        // After wrapper'ı clip-path ile kes (sağdan kesme)
        const clipRight = 100 - percentage;
        elements.afterWrapper.style.clipPath = `inset(0 ${clipRight}% 0 0)`;
        elements.sliderHandle.style.left = `${percentage}%`;
    }

    function moveSlider(e) {
        if (!isSliding) return;

        const rect = elements.comparisonSlider.getBoundingClientRect();
        let x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;

        // Sınırlar
        x = Math.max(0, Math.min(x, rect.width));

        const percentage = (x / rect.width) * 100;
        updateSlider(percentage);
    }

    // Mouse events
    elements.comparisonSlider.addEventListener('mousedown', (e) => {
        isSliding = true;
        moveSlider(e);
    });

    window.addEventListener('mousemove', moveSlider);
    window.addEventListener('mouseup', () => { isSliding = false; });

    // Touch events
    elements.comparisonSlider.addEventListener('touchstart', (e) => {
        isSliding = true;
        moveSlider(e);
    });

    window.addEventListener('touchmove', moveSlider);
    window.addEventListener('touchend', () => { isSliding = false; });

    // ─────────────────────────────────────────────────────────────────────────
    // § FORMAT SEÇİMİ
    // ─────────────────────────────────────────────────────────────────────────
    elements.formatOptions.forEach(option => {
        option.addEventListener('click', () => {
            elements.formatOptions.forEach(o => o.classList.remove('active'));
            option.classList.add('active');
            state.selectedFormat = option.dataset.format;
        });
    });

    // ─────────────────────────────────────────────────────────────────────────
    // § İNDİRME İŞLEMİ
    // ─────────────────────────────────────────────────────────────────────────
    elements.downloadBtn.addEventListener('click', async () => {
        if (!state.restoredImageSrc) return;

        try {
            // Canvas ile format dönüşümü
            const img = new Image();
            img.crossOrigin = 'anonymous';

            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                // Format seçimi
                let mimeType, extension;
                switch (state.selectedFormat) {
                    case 'jpeg':
                        mimeType = 'image/jpeg';
                        extension = 'jpg';
                        break;
                    case 'webp':
                        mimeType = 'image/webp';
                        extension = 'webp';
                        break;
                    default:
                        mimeType = 'image/png';
                        extension = 'png';
                }

                // İndir
                canvas.toBlob((blob) => {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `restored-${Date.now()}.${extension}`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                }, mimeType, 0.95);
            };

            img.src = state.restoredImageSrc;

        } catch (error) {
            console.error('Download error:', error);
            alert('İndirme sırasında bir hata oluştu.');
        }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // § YENİ YÜKLEME & YENİDEN DENEME
    // ─────────────────────────────────────────────────────────────────────────
    elements.newUploadBtn.addEventListener('click', () => {
        resetUploadUI();
        state.restoredImageSrc = null;
        showView('uploadView');
    });

    elements.retryBtn.addEventListener('click', () => {
        if (state.currentFile) {
            startRestoration();
        } else {
            resetUploadUI();
            showView('uploadView');
        }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // § API KEY KONTROLÜ (Başlangıçta)
    // ─────────────────────────────────────────────────────────────────────────
    if (window.restoreAPI && !window.restoreAPI.hasApiKey()) {
        console.warn('⚠️ API Key bulunamadı!');
        console.log('📝 config.js dosyasını açın ve API_KEY alanını doldurun.');
        console.log('🔗 API Key almak için: https://aistudio.google.com/apikey');
    }
});
