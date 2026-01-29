document.addEventListener('DOMContentLoaded', () => {
    const uploadContainer = document.getElementById('upload-container');
    const fileInput = document.getElementById('file-input');
    const processingView = document.getElementById('processing-view');
    const resultView = document.getElementById('result-view');
    const resetBtn = document.getElementById('reset-btn');

    // Slider Elements
    const slider = document.getElementById('comparison-slider');
    const afterWrapper = slider ? slider.querySelector('.after') : null;
    const handle = slider ? slider.querySelector('.handle') : null;
    const imgBefore = document.getElementById('img-before');
    const imgAfter = document.getElementById('img-after');

    // State
    let isDragging = false;

    // Safely exit if not on app page
    if (!uploadContainer) return;

    // --- Navigation / Workflow ---
    // Single page toggle removed


    resetBtn.addEventListener('click', () => {
        resultView.classList.add('hidden');
        uploadContainer.classList.remove('hidden');
        // Clear images
        imgBefore.src = '';
        imgAfter.src = '';
    });

    // --- Upload Logic ---
    const uploadPrompt = document.getElementById('upload-prompt');
    const fileReady = document.getElementById('file-ready');
    const fileNameDisplay = document.getElementById('file-name');
    const transformBtn = document.getElementById('transform-btn');
    let currentFileSrc = null;

    // Reset UI helper
    function resetUploadUI() {
        uploadPrompt.classList.remove('hidden');
        fileReady.classList.add('hidden');
        currentFileSrc = null;
    }

    resetBtn.addEventListener('click', () => {
        resultView.classList.add('hidden');
        uploadContainer.classList.remove('hidden');
        resetUploadUI();
        imgBefore.src = '';
        imgAfter.src = '';
    });

    uploadContainer.addEventListener('click', (e) => {
        // Only trigger file input if we are in the prompt state, not clicking the button
        if (e.target !== transformBtn && uploadPrompt.contains(e.target)) {
            fileInput.click();
        }
    });

    // Make sure clicking the transform button doesn't trigger upload
    transformBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentFileSrc) {
            startProcessing(currentFileSrc);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    uploadContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadContainer.classList.add('drag-over');
    });

    uploadContainer.addEventListener('dragleave', () => {
        uploadContainer.classList.remove('drag-over');
    });

    uploadContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadContainer.classList.remove('drag-over');
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    function handleFile(file) {
        if (!file.type.startsWith('image/')) {
            alert('Lütfen bir resim dosyası yükleyin.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            currentFileSrc = e.target.result;
            // Update UI to Ready State
            fileNameDisplay.textContent = file.name;
            uploadPrompt.classList.add('hidden');
            fileReady.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }

    function startProcessing(src) {
        uploadContainer.classList.add('hidden');
        processingView.classList.remove('hidden');

        // SIMULATION: In a real app, we'd send 'src' to an API here.
        // For now, we simulate a delay and use the SAME image for before/after
        // OR ideally, we'd have a 'restored' version. 
        // Since I can't generate a real AI restored image on the fly without an API,
        // I will apply a CSS filter to the "After" image to simulate a change (e.g. brighter, sharper)
        // or just use the same image to demonstrate the slider UI.

        // Let's use the same image but maybe we can pretend restoration 
        // by applying some CSS filters to the 'after' img element in JS for the demo?
        // Actually, let's just show the UI mechanics.

        setTimeout(() => {
            processingView.classList.add('hidden');
            showResult(src, src); // Passing same image for demo purposes
        }, 3000);
    }

    function showResult(beforeSrc, afterSrc) {
        imgBefore.src = beforeSrc;

        // For the demo "Wow" factor, let's fake a restoration
        // In a real scenario, afterSrc would be the response from the API.
        // Here we just use the original. Use grayscale for before maybe? 
        // Nah, let's keep it simple.
        imgAfter.src = afterSrc;

        // Apply a visual difference for the demo so the slider does something visible
        imgAfter.style.filter = "contrast(1.2) brightness(1.1) saturate(1.2)";
        imgBefore.style.filter = "sepia(0.5) contrast(0.9)"; // Make "old" look old

        resultView.classList.remove('hidden');

        // Reset slider position
        afterWrapper.style.width = '50%';
        handle.style.left = '50%';
    }

    // --- Slider Logic ---

    // Mouse Events
    slider.addEventListener('mousedown', (e) => {
        isDragging = true;
        moveSlider(e);
    });

    window.addEventListener('mouseup', () => {
        isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        moveSlider(e);
    });

    // Touch Events
    slider.addEventListener('touchstart', (e) => {
        isDragging = true;
        moveSlider(e.touches[0]);
    });

    window.addEventListener('touchend', () => {
        isDragging = false;
    });

    window.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        moveSlider(e.touches[0]);
    });

    function moveSlider(e) {
        const rect = slider.getBoundingClientRect();
        let x = e.clientX - rect.left;

        // Constraints
        if (x < 0) x = 0;
        if (x > rect.width) x = rect.width;

        const percentage = (x / rect.width) * 100;

        afterWrapper.style.width = `${percentage}%`;
        handle.style.left = `${percentage}%`;
    }
});
