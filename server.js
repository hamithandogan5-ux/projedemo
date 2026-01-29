/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🖥️ RESTORE AI — GÜVENLİ SUNUCU
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Bu sunucu:
 * 1. .env dosyasından API key'i okur
 * 2. Statik dosyaları serve eder
 * 3. API isteklerini güvenli şekilde proxy'ler
 * 
 * Kullanım: node server.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// .env dosyasını oku
function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    const env = {};

    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        content.split('\n').forEach(line => {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('#')) {
                const [key, ...valueParts] = trimmed.split('=');
                if (key && valueParts.length > 0) {
                    env[key.trim()] = valueParts.join('=').trim();
                }
            }
        });
    }

    return env;
}

const ENV = loadEnv();
const PORT = 8080;

// MIME types
const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// Sunucu oluştur
const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);

    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // API endpoint - config bilgisini döndür
    if (url.pathname === '/api/config') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            hasApiKey: !!ENV.GEMINI_API_KEY,
            // API key'i frontend'e göndermiyoruz, sadece var mı yok mu
        }));
        return;
    }

    // API endpoint - Gemini'ye proxy
    if (url.pathname === '/api/restore' && req.method === 'POST') {
        let body = '';

        req.on('data', chunk => { body += chunk; });
        req.on('end', async () => {
            try {
                const { imageBase64, mimeType, additionalPrompt } = JSON.parse(body);

                if (!ENV.GEMINI_API_KEY) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'API_KEY_MISSING' }));
                    return;
                }

                // Gemini API'ye istek
                const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${ENV.GEMINI_API_KEY}`;

                const prompt = `# Autonomous Historical Reconstruction Agent

You are an expert historical reconstructionist and visual artist. Your task is to take the provided user-uploaded reference image, analyze its content autonomously, and generate a new, high-fidelity image representing the subject in its **original, pristine state** at the moment of its creation or prime existence.

**Do not ask the user for details.** You must deduce the subject and context solely from the visual input using the following logic:

### STEP 1: AUTONOMOUS VISUAL ANALYSIS
1. **Identify the Subject:** Determine if the image contains a ruined structure, an ancient artifact (coin, tool, weapon), or biological remains (skeleton, mummy).
2. **Identify the Era:** Estimate the historical period (e.g., Roman, Ottoman, Ancient Egyptian) based on architectural style or design markers.
3. **Identify the Perspective:** Lock the camera angle and composition to match the reference image exactly.

### STEP 2: RECONSTRUCTION PROTOCOL (Execute based on Step 1)

**CASE A: IF the subject is ARCHITECTURE (Ruins, Walls, Temples, Castles)**
* **Action:** Reconstruct the building completely.
* **Details:** Add missing roofs, domes, and towers. Convert broken stone walls into smooth, freshly plastered or cut stone surfaces. Restore vibrant paint, mosaics, and decorations.
* **Environment:** Remove all overgrowth, moss, rubble, and erosion. Show the surrounding area as clean and active (e.g., paved streets, lit torches).
* **Atmosphere:** The building must look "brand new" and structurally sound, as if construction finished yesterday.

**CASE B: IF the subject is an ARTIFACT (Coins, Statues, Jewelry, Weapons)**
* **Action:** Restore to "Mint Condition."
* **Details:** Remove all rust, corrosion (patina), cracks, and dirt. Metals (gold, silver, bronze) must shine brightly. Stone or marble statues must be smooth and possibly painted (if historically accurate). Inscriptions/text must be sharp and legible.
* **Environment:** Place it on a neutral, professional presentation background or in its natural context of use.

**CASE C: IF the subject is BIOLOGICAL (Skeletons, Mummies, Fossils)**
* **Action:** Perform a forensic facial/body reconstruction.
* **Details:** Do NOT generate a skeleton. Generate the **living person or creature**. Add skin, hair, eyes, and muscle mass appropriate for the bone structure.
* **Attire:** Dress the person in period-accurate clothing based on the archaeological context.
* **Expression:** Vital, alive, and healthy.

### STEP 3: FINAL IMAGE GENERATION PARAMS
* **Style:** Photorealistic, Cinematic, 8k Resolution, Unreal Engine 5 Render style.
* **Lighting:** Natural, bright daylight (to highlight the "newness").
* **Negative Constraint:** Disregard all damage, weathering, cracks, ruins, moss, rust, and signs of aging present in the source image.

**Output:** Provide ONLY the reconstructed image based on this logic.${additionalPrompt ? `\\n\\nADDITIONAL CONTEXT: ${additionalPrompt}` : ''}`;

                const requestBody = {
                    contents: [{
                        parts: [
                            // Önce görseli gönder
                            {
                                inlineData: {
                                    mimeType: mimeType || 'image/jpeg',
                                    data: imageBase64
                                }
                            },
                            // Sonra prompt'u gönder (referans vurgusu ekle)
                            {
                                text: `Look at the image above. It shows a RUINED, DAMAGED, or AGED subject (Architecture, Artifact, or Biological).
Your goal is to RECONSTRUCT it to its PRISTINE, ORIGINAL, BRAND-NEW CONDITION using the visual cues as a blueprint.

**TASK: AUTONOMOUS RECONSTRUCTION**

**CASE 1: IF IT IS A BUILDING / ARCHITECTURE (Ruins, Temples, Castles)**
- **ROLE:** Visionary Architect.
- **ACTION:** Build it NEW. Don't just patch cracks.
- **Blueprints:** Use the ruins to define the scale and footprint.
- **Construction:** Erect full walls where they are broken. Build complete roofs (domes, tiles) where they are missing. Stand up fallen columns.
- **Finish:** Freshly cut stone, gleaming marble, vibrant paint, polished metal. No moss, no dirt, no rubble. "Grand Opening" day atmosphere.

**CASE 2: IF IT IS BIOLOGICAL / ORGANIC (Mummy, Skeleton, Fossil)**
- **ROLE:** Forensic Artist & Time Traveler.
- **ACTION:** Bring it back to LIFE.
- **Reconstruction:** Use the bone structure/mummy shape as the frame. Add flesh, muscle, skin, and hair.
- **Context:** If it's a person/mummy, show them ALIVE, healthy, breathing, and dressed in period-accurate clean clothing.
- **Vitality:** Bright eyes, healthy skin tone. NOT a zombie. A living human (or animal) from that era.

**CASE 3: IF IT IS AN ARTIFACT (Statue, Coin, Tool, Weapon)**
- **ROLE:** Master Craftsman.
- **ACTION:** Restore to MINT CONDITION.
- **Detail:** Remove rust, patina, corrosion. Polish gold/silver/bronze to a mirror shine.
- **Quality:** Sharp engravings, smooth surfaces. It should look like it just came out of the workshop.

**GENERAL RULES:**
- **PERSPECTIVE:** Keep the EXACT same camera angle, pose, and composition as the reference image.
- **LIGHTING:** Bright, clear, revealing daylight.
- **STYLE:** Hyper-realistic, 8K, Cinematic.

**OUTPUT:** A single high-quality image of the RESTORED subject.${additionalPrompt ? `\n\nADDITIONAL CONTEXT: ${additionalPrompt}` : ''}`
                            }
                        ]
                    }],
                    generationConfig: {
                        responseModalities: ["image", "text"],
                        temperature: 0.4,
                        topK: 32,
                        topP: 1
                    }
                };

                console.log('🚀 Sending request to Gemini API...');

                const response = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestBody)
                });

                const data = await response.json();

                // Debug: API yanıtını logla
                console.log('📥 API Response:', JSON.stringify(data, null, 2));

                res.writeHead(response.ok ? 200 : response.status, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(data));

            } catch (error) {
                console.error('Proxy error:', error);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'SERVER_ERROR', message: error.message }));
            }
        });
        return;
    }

    // Statik dosya serve
    let filePath = url.pathname === '/' ? '/index.html' : url.pathname;

    // .env dosyasına erişimi engelle
    if (filePath.includes('.env')) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    const fullPath = path.join(__dirname, filePath);
    const ext = path.extname(fullPath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    try {
        const content = fs.readFileSync(fullPath);
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
    } catch (error) {
        if (error.code === 'ENOENT') {
            res.writeHead(404);
            res.end('Not Found');
        } else {
            res.writeHead(500);
            res.end('Server Error');
        }
    }
});

server.listen(PORT, () => {
    console.log('');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('  🏛️  RESTORE AI — Güvenli Sunucu');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('');
    console.log(`  📍 Sunucu adresi: http://localhost:${PORT}`);
    console.log(`  🔐 API Key: ${ENV.GEMINI_API_KEY ? '✅ Yüklendi' : '❌ Bulunamadı!'}`);
    console.log('');

    if (!ENV.GEMINI_API_KEY) {
        console.log('  ⚠️  .env dosyasına GEMINI_API_KEY ekleyin!');
        console.log('');
    }

    console.log('  Sunucuyu durdurmak için: Ctrl+C');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('');
});
