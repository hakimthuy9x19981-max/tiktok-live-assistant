/* ==========================================================================
   TikTok Live Assistant - Core Logic Engine
   Features:
   - Priority Non-Overlapping Speech Queue System
   - Prefer TikTok Display Name (Nickname) over Username/ID
   - High Priority Gift Thank-You Stream
   - Customizable Random Template System
   - Vietnamese Speech Synthesis (TTS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- Application State ---
    const STATE = {
        connected: false,
        ttsEnabled: true,
        greetTtsEnabled: true,
        giftTtsEnabled: true,
        speechSynthesis: window.speechSynthesis || null,
        selectedVoice: null,
        speechRate: 1.0,
        speechPitch: 1.0,
        speechVolume: 1.0,
        
        // Priority Queues
        isSpeaking: false,
        giftQueue: [],    // HIGH PRIORITY: Array of text strings
        greetQueue: [],   // NORMAL PRIORITY: Array of text strings
        
        // Background Music (BGM) Engine State - Hot US-UK & TikTok Hits
        bgmEnabled: false,
        bgmVolume: 0.25,
        bgmAudio: new Audio(),
        bgmCurrentTrack: null,
        audioCtx: null,
        synthInterval: null,
        useSynthMode: false,
        bgmPlaylist: [
            { title: "🔥 Stay - Pop Dance Hit Vibe", url: "https://ia800701.us.archive.org/26/items/LofiBeats/Lofi1.mp3" },
            { title: "🔥 Blinding Lights - Retro Synth Pop Beat", url: "https://ia801503.us.archive.org/15/items/chill-lofi-song/ChillLofiSong.mp3" },
            { title: "🔥 Levitating - Disco Dance Hit Beat", url: "https://ia800701.us.archive.org/26/items/LofiBeats/Lofi2.mp3" },
            { title: "🔥 Shape of You - Tropical Pop Vibe", url: "https://cdn.pixabay.com/download/audio/2022/10/14/audio_9939f792e3.mp3" },
            { title: "🔥 Dance Monkey - Viral Dance Beat", url: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3" },
            { title: "🎹 Ambient Synth Lofi Beats (Built-in Mode)", url: "synth" }
        ],

        // Default Random Templates (100% English - Rich Collection)
        greetings: JSON.parse(localStorage.getItem('tt_greetings_en_v2')) || [
            "Welcome {user} to the stream!",
            "Hey {user}, thanks for joining!",
            "Hello {user}, hope you enjoy the stream!",
            "Welcome in {user}, glad to have you here!",
            "Hi {user}, welcome aboard!",
            "Greetings {user}, awesome to see you!",
            "Hey {user}, welcome to the live!",
            "Hello {user}, happy to have you with us!",
            "Welcome {user}, make yourself at home!",
            "Hey there {user}, good to see you!",
            "Hi {user}, hope you're having a great day!",
            "Welcome {user}, thanks for stopping by!",
            "Hello {user}, enjoy your stay!",
            "Hey {user}, welcome to the party!",
            "Welcome {user}, feel free to chat!",
            "Hi {user}, so glad you joined us today!",
            "Hey {user}, welcome in! How are you doing?",
            "Hello {user}, great to see you here!",
            "Welcome {user}, sit back and relax!",
            "Hey {user}, thanks for tuning in!",
            "Hi {user}, big welcome to the live stream!",
            "Hello {user}, awesome having you with us!",
            "Welcome {user}, hope you have fun today!",
            "Hey {user}, welcome to the vibe zone!",
            "Hi {user}, welcome to our community!",
            "Hello {user}, super excited to have you here!",
            "Welcome {user}, glad you made it!",
            "Hey {user}, nice to meet you!",
            "Hi {user}, warm welcome to the live!",
            "Hello {user}, thanks for spending time with us!"
        ],
        
        giftThanks: JSON.parse(localStorage.getItem('tt_gift_thanks_en_v2')) || [
            "Thank you {user} for the {gift}!",
            "Wow, thank you {user} for sending the {gift}!",
            "Big thanks to {user} for the {gift}!",
            "Appreciate you {user} for the awesome {gift}!",
            "Thank you {user} for supporting with {gift}!",
            "You are amazing {user}, thank you for the {gift}!",
            "Shoutout to {user} for the generous {gift}!",
            "Thank you so much {user} for the lovely {gift}!",
            "Much love {user} for the {gift}!",
            "Huge thanks {user} for the awesome {gift}!",
            "Thank you {user}, your {gift} is greatly appreciated!",
            "Thanks a ton {user} for the sweet {gift}!",
            "You rock {user}! Thank you for the {gift}!",
            "Thank you {user} for the wonderful {gift}!",
            "Sending big love to {user} for the {gift}!"
        ]
    };

    // --- DOM Elements ---
    const elements = {
        navTabs: document.querySelectorAll('.nav-tab'),
        tabPanes: document.querySelectorAll('.tab-pane'),
        btnTTSState: document.getElementById('btnTTSState'),
        connStatusBadge: document.getElementById('connStatusBadge'),
        tiktokUsername: document.getElementById('tiktokUsername'),
        btnConnect: document.getElementById('btnConnect'),
        
        // BGM Controls
        btnBGMState: document.getElementById('btnBGMState'),
        btnNextBGM: document.getElementById('btnNextBGM'),
        currentBgmTitle: document.getElementById('currentBgmTitle'),
        bgmVolume: document.getElementById('bgmVolume'),
        bgmVolumeVal: document.getElementById('bgmVolumeVal'),
        btnToggleBgmPlay: document.getElementById('btnToggleBgmPlay'),
        btnRandomBgm: document.getElementById('btnRandomBgm'),

        speakingPulse: document.getElementById('speakingPulse'),
        currentSpeechText: document.getElementById('currentSpeechText'),
        giftQueueCount: document.getElementById('giftQueueCount'),
        greetQueueCount: document.getElementById('greetQueueCount'),
        
        simJoinBtn: document.getElementById('simJoinBtn'),
        simGiftRoseBtn: document.getElementById('simGiftRoseBtn'),
        simGiftHeartBtn: document.getElementById('simGiftHeartBtn'),
        simGiftLionBtn: document.getElementById('simGiftLionBtn'),
        
        eventLogContainer: document.getElementById('eventLogContainer'),
        btnClearLog: document.getElementById('btnClearLog'),
        
        newGreetInput: document.getElementById('newGreetInput'),
        btnAddGreet: document.getElementById('btnAddGreet'),
        greetList: document.getElementById('greetList'),
        
        newGiftInput: document.getElementById('newGiftInput'),
        btnAddGift: document.getElementById('btnAddGift'),
        giftList: document.getElementById('giftList'),
        
        voiceSelect: document.getElementById('voiceSelect'),
        speechRate: document.getElementById('speechRate'),
        rateVal: document.getElementById('rateVal'),
        speechPitch: document.getElementById('speechPitch'),
        pitchVal: document.getElementById('pitchVal'),
        speechVolume: document.getElementById('speechVolume'),
        volumeVal: document.getElementById('volumeVal'),
        btnTestVoice: document.getElementById('btnTestVoice')
    };

    // ==========================================================================
    // 1.5 Background Music (BGM) Engine & Audio Ducking
    // ==========================================================================

    function initAudioContext() {
        if (!STATE.audioCtx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) STATE.audioCtx = new AudioCtx();
        }
        if (STATE.audioCtx && STATE.audioCtx.state === 'suspended') {
            STATE.audioCtx.resume();
        }
    }

    /**
     * Bộ tạo nhạc nền Lofi Synth tự động phát trực tiếp từ trình duyệt (Không bao giờ lỗi link)
     */
    function startSynthBeats() {
        stopSynthBeats();
        initAudioContext();
        if (!STATE.audioCtx) return;

        STATE.useSynthMode = true;
        const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 659.25]; // C E G B C E (Soft Chord)
        let noteIdx = 0;

        STATE.synthInterval = setInterval(() => {
            if (!STATE.bgmEnabled || !STATE.useSynthMode) return;
            try {
                const osc = STATE.audioCtx.createOscillator();
                const gain = STATE.audioCtx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(notes[noteIdx % notes.length], STATE.audioCtx.currentTime);

                const currentVol = STATE.isSpeaking ? (STATE.bgmVolume * 0.15) : (STATE.bgmVolume * 0.4);
                gain.gain.setValueAtTime(currentVol, STATE.audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, STATE.audioCtx.currentTime + 1.2);

                osc.connect(gain);
                gain.connect(STATE.audioCtx.destination);

                osc.start();
                osc.stop(STATE.audioCtx.currentTime + 1.2);

                noteIdx = Math.floor(Math.random() * notes.length);
            } catch (e) {
                console.log('Synth error:', e);
            }
        }, 800);
    }

    function stopSynthBeats() {
        if (STATE.synthInterval) {
            clearInterval(STATE.synthInterval);
            STATE.synthInterval = null;
        }
        STATE.useSynthMode = false;
    }

    function playRandomBGM() {
        initAudioContext();
        if (STATE.bgmPlaylist.length === 0) return;
        
        let nextTrack;
        do {
            const idx = Math.floor(Math.random() * STATE.bgmPlaylist.length);
            nextTrack = STATE.bgmPlaylist[idx];
        } while (STATE.bgmPlaylist.length > 1 && STATE.bgmCurrentTrack === nextTrack);

        STATE.bgmCurrentTrack = nextTrack;

        if (elements.currentBgmTitle) {
            elements.currentBgmTitle.textContent = nextTrack.title;
        }

        if (nextTrack.url === 'synth') {
            STATE.bgmAudio.pause();
            startSynthBeats();
        } else {
            stopSynthBeats();
            STATE.bgmAudio.crossOrigin = "anonymous";
            STATE.bgmAudio.src = nextTrack.url;
            STATE.bgmAudio.volume = STATE.bgmVolume;
            
            if (STATE.bgmEnabled) {
                STATE.bgmAudio.play().catch(err => {
                    console.log('MP3 Play Error, falling back to Synth mode:', err);
                    startSynthBeats(); // Auto fallback to Synth mode if MP3 link blocked
                });
            }
        }
    }

    function toggleBGM() {
        initAudioContext();
        STATE.bgmEnabled = !STATE.bgmEnabled;

        if (STATE.bgmEnabled) {
            elements.btnBGMState.classList.add('active');
            if (elements.btnToggleBgmPlay) elements.btnToggleBgmPlay.classList.add('active');
            
            if (!STATE.bgmCurrentTrack) {
                playRandomBGM();
            } else if (STATE.bgmCurrentTrack.url === 'synth') {
                startSynthBeats();
            } else {
                STATE.bgmAudio.play().catch(err => {
                    console.log('Play Error, fallback to Synth mode:', err);
                    startSynthBeats();
                });
            }
            logEvent('info', `🎵 BGM Enabled: ${STATE.bgmCurrentTrack ? STATE.bgmCurrentTrack.title : 'Playing Beat'}`);
        } else {
            elements.btnBGMState.classList.remove('active');
            if (elements.btnToggleBgmPlay) elements.btnToggleBgmPlay.classList.remove('active');
            
            STATE.bgmAudio.pause();
            stopSynthBeats();
            if (elements.currentBgmTitle) elements.currentBgmTitle.textContent = 'Paused (Tắt Nhạc Nền)';
            logEvent('info', '🎵 BGM Paused');
        }
    }

    function duckBGM(isSpeaking) {
        if (!STATE.bgmEnabled) return;
        if (STATE.useSynthMode) return; // Handled dynamically inside synth interval
        
        if (isSpeaking) {
            STATE.bgmAudio.volume = STATE.bgmVolume * 0.2;
        } else {
            STATE.bgmAudio.volume = STATE.bgmVolume;
        }
    }

    STATE.bgmAudio.addEventListener('ended', () => {
        if (STATE.bgmEnabled) {
            playRandomBGM();
        }
    });

    const btnSelectLocalBgm = document.getElementById('btnSelectLocalBgm');
    const localBgmFileInput = document.getElementById('localBgmFileInput');
    const customBgmUrlInput = document.getElementById('customBgmUrlInput');
    const btnAddCustomBgm = document.getElementById('btnAddCustomBgm');

    // Chọn file nhạc MP3 trực tiếp từ bộ nhớ điện thoại / máy tính
    if (btnSelectLocalBgm && localBgmFileInput) {
        btnSelectLocalBgm.addEventListener('click', () => {
            localBgmFileInput.click();
        });

        localBgmFileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            if (files.length === 0) return;

            let addedCount = 0;
            files.forEach(file => {
                const blobUrl = URL.createObjectURL(file);
                const trackTitle = `🎵 ${file.name.replace(/\.[^/.]+$/, "")}`;
                STATE.bgmPlaylist.unshift({ title: trackTitle, url: blobUrl });
                addedCount++;
            });

            // Tự động bật nhạc nền và phát bài vừa chọn
            STATE.bgmEnabled = true;
            STATE.bgmCurrentTrack = STATE.bgmPlaylist[0];
            STATE.bgmAudio.src = STATE.bgmCurrentTrack.url;
            STATE.bgmAudio.play().catch(err => console.log('Audio Play Error:', err));

            if (elements.currentBgmTitle) elements.currentBgmTitle.textContent = STATE.bgmCurrentTrack.title;
            if (elements.btnBGMState) elements.btnBGMState.classList.add('active');
            if (elements.btnToggleBgmPlay) elements.btnToggleBgmPlay.classList.add('active');

            logEvent('info', `📂 Đã thêm ${addedCount} bài hát từ bộ nhớ máy vào danh sách phát ngẫu nhiên!`);
        });
    }

    if (btnAddCustomBgm && customBgmUrlInput) {
        btnAddCustomBgm.addEventListener('click', () => {
            const url = customBgmUrlInput.value.trim();
            if (url) {
                const trackName = `🔥 Custom Track #${STATE.bgmPlaylist.length + 1}`;
                STATE.bgmPlaylist.unshift({ title: trackName, url: url });
                customBgmUrlInput.value = '';
                
                // Play new custom track immediately
                STATE.bgmEnabled = true;
                STATE.bgmCurrentTrack = STATE.bgmPlaylist[0];
                STATE.bgmAudio.src = url;
                STATE.bgmAudio.play().catch(e => console.log('Play error:', e));
                
                if (elements.currentBgmTitle) elements.currentBgmTitle.textContent = trackName;
                if (elements.btnBGMState) elements.btnBGMState.classList.add('active');
                logEvent('info', `🎵 Added and playing custom MP3 track: ${url}`);
            }
        });
    }

    elements.btnBGMState.addEventListener('click', toggleBGM);
    elements.btnNextBGM.addEventListener('click', () => {
        playRandomBGM();
        logEvent('info', `🔀 Switched BGM Track: ${STATE.bgmCurrentTrack.title}`);
    });
    if (elements.btnToggleBgmPlay) elements.btnToggleBgmPlay.addEventListener('click', toggleBGM);
    if (elements.btnRandomBgm) elements.btnRandomBgm.addEventListener('click', () => {
        playRandomBGM();
        logEvent('info', `🔀 Switched BGM Track: ${STATE.bgmCurrentTrack.title}`);
    });

    if (elements.bgmVolume) {
        elements.bgmVolume.addEventListener('input', (e) => {
            STATE.bgmVolume = parseFloat(e.target.value);
            if (!STATE.isSpeaking) {
                STATE.bgmAudio.volume = STATE.bgmVolume;
            }
            if (elements.bgmVolumeVal) {
                elements.bgmVolumeVal.textContent = Math.round(STATE.bgmVolume * 100) + '%';
            }
        });
    }
    elements.navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            elements.navTabs.forEach(t => t.classList.remove('active'));
            elements.tabPanes.forEach(p => p.classList.remove('active'));
            
            tab.classList.add('active');
            const paneId = tab.getAttribute('data-tab');
            document.getElementById(paneId).classList.add('active');
        });
    });

    // Kích hoạt tự động mở khóa SpeechSynthesis trên Chrome/Edge/Cốc Cốc khi người dùng nhấp vào trang
    document.addEventListener('click', () => {
        if (window.speechSynthesis && window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
        }
    });

    function updateTTSVisibility() {
        const logCard = document.querySelector('.log-card');
        const commentFeed = document.getElementById('commentFeedContainer');

        if (STATE.ttsEnabled) {
            if (logCard) logCard.style.display = 'flex';
            if (commentFeed) commentFeed.style.maxHeight = '280px';
        } else {
            // Khi TẮT TTS: Ẩn bảng khoanh đỏ (log-card) và mở rộng tối đa khung bình luận!
            if (logCard) logCard.style.display = 'none';
            if (commentFeed) commentFeed.style.maxHeight = '560px';
        }
    }

    elements.btnTTSState.addEventListener('click', () => {
        STATE.ttsEnabled = !STATE.ttsEnabled;
        updateTTSVisibility();

        if (STATE.ttsEnabled) {
            elements.btnTTSState.classList.add('active');
            elements.btnTTSState.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
            if (STATE.speechSynthesis) {
                STATE.speechSynthesis.cancel();
                STATE.speechSynthesis.resume();
            }
            logEvent('System', 'Đã BẬT giọng đọc âm thanh TTS.');
            enqueueSpeech("TTS speech enabled.", true);
        } else {
            elements.btnTTSState.classList.remove('active');
            elements.btnTTSState.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
            if (STATE.speechSynthesis) STATE.speechSynthesis.cancel();
            STATE.isSpeaking = false;
            STATE.giftQueue = [];
            STATE.greetQueue = [];
            updateSpeechUI('Đã tắt âm thanh TTS', false);
            logEvent('System', 'Đã TẮT giọng đọc âm thanh TTS.');
        }
    });

    // ==========================================================================
    // 2. PRIORITY NON-OVERLAPPING SPEECH QUEUE ENGINE
    // ==========================================================================
    
    // Sự kiện Nút bật/tắt Độc Lập luồng TTS Chào Hỏi
    const btnToggleGreetTts = document.getElementById('btnToggleGreetTts');
    const lblGreetTtsStatus = document.getElementById('lblGreetTtsStatus');
    if (btnToggleGreetTts) {
        btnToggleGreetTts.addEventListener('click', () => {
            STATE.greetTtsEnabled = !STATE.greetTtsEnabled;
            if (STATE.greetTtsEnabled) {
                btnToggleGreetTts.className = 'btn-stream-toggle active';
                if (lblGreetTtsStatus) lblGreetTtsStatus.textContent = 'BẬT';
                logEvent('info', '🙋‍♂️ Đã BẬT giọng đọc Chào Mừng.');
            } else {
                btnToggleGreetTts.className = 'btn-stream-toggle muted';
                if (lblGreetTtsStatus) lblGreetTtsStatus.textContent = 'TẮT';
                STATE.greetQueue = [];
                logEvent('info', '🔇 Đã TẮT giọng đọc Chào Mừng.');
            }
        });
    }

    // Sự kiện Nút bật/tắt Độc Lập luồng TTS Cảm Ơn Quà
    const btnToggleGiftTts = document.getElementById('btnToggleGiftTts');
    const lblGiftTtsStatus = document.getElementById('lblGiftTtsStatus');
    if (btnToggleGiftTts) {
        btnToggleGiftTts.addEventListener('click', () => {
            STATE.giftTtsEnabled = !STATE.giftTtsEnabled;
            if (STATE.giftTtsEnabled) {
                btnToggleGiftTts.className = 'btn-stream-toggle active';
                if (lblGiftTtsStatus) lblGiftTtsStatus.textContent = 'BẬT';
                logEvent('info', '🎁 Đã BẬT giọng đọc Cảm Ơn Quà.');
            } else {
                btnToggleGiftTts.className = 'btn-stream-toggle muted';
                if (lblGiftTtsStatus) lblGiftTtsStatus.textContent = 'TẮT';
                STATE.giftQueue = [];
                logEvent('info', '🔇 Đã TẮT giọng đọc Cảm Ơn Quà.');
            }
        });
    }

    /**
     * Thêm thông báo vào Hàng chờ ưu tiên
     * @param {string} text - Nội dung câu đọc
     * @param {boolean} isGift - True nếu là Cảm ơn Tặng quà (ƯU TIÊN CAO)
     */
    function enqueueSpeech(text, isGift = false) {
        if (!STATE.ttsEnabled || !text) return;

        if (isGift) {
            // Kiểm tra công tắc đọc quà
            if (!STATE.giftTtsEnabled) return;
            STATE.giftQueue.push(text);
        } else {
            // Kiểm tra công tắc đọc chào hỏi
            if (!STATE.greetTtsEnabled) return;
            if (STATE.greetQueue.length < 10) {
                STATE.greetQueue.push(text);
            }
        }

        updateQueueCounters();
        processSpeechQueue();
    }

    // Tự động duy trì trạng thái hoạt động (Keep-Alive) cho SpeechSynthesis không bao giờ bị đứng
    setInterval(() => {
        if (window.speechSynthesis && window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
        }
    }, 5000);

    /**
     * Xử lý phát âm thanh xếp hàng (Tuyệt đối KHÔNG đè âm thanh, chuẩn giọng Tiếng Anh en-US)
     */
    function processSpeechQueue() {
        if (STATE.isSpeaking) return;
        if (!STATE.ttsEnabled) return;
        if (!window.speechSynthesis) return;

        // Tự động mở khóa nếu bị tạm dừng
        if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
        }

        // ƯU TIÊN LUỒNG CẢM ƠN QUÀ TRƯỚC
        let nextText = null;
        if (STATE.giftQueue.length > 0) {
            nextText = STATE.giftQueue.shift();
        } else if (STATE.greetQueue.length > 0) {
            nextText = STATE.greetQueue.shift();
        }

        updateQueueCounters();

        if (!nextText) {
            updateSpeechUI('Sẵn sàng lắng nghe...', false);
            return;
        }

        try {
            const utterance = new SpeechSynthesisUtterance(nextText);
            utterance.lang = 'en-US';
            utterance.rate = STATE.speechRate || 1.0;
            utterance.pitch = STATE.speechPitch || 1.0;
            utterance.volume = STATE.speechVolume || 1.0;

            if (STATE.selectedVoice) {
                utterance.voice = STATE.selectedVoice;
            }

            STATE.isSpeaking = true;
            updateSpeechUI(nextText, true);
            duckBGM(true); // Giảm nhạc nền khi TTS đọc

            utterance.onend = () => {
                STATE.isSpeaking = false;
                duckBGM(false);
                setTimeout(processSpeechQueue, 150);
            };

            utterance.onerror = (e) => {
                console.error('Speech TTS Error:', e);
                STATE.isSpeaking = false;
                duckBGM(false);
                if (window.speechSynthesis) window.speechSynthesis.resume();
                setTimeout(processSpeechQueue, 150);
            };

            window.speechSynthesis.speak(utterance);
        } catch (err) {
            console.error('TTS Speak Exception:', err);
            STATE.isSpeaking = false;
            duckBGM(false);
            setTimeout(processSpeechQueue, 150);
        }
    }

    function updateSpeechUI(text, isSpeaking) {
        if (elements.currentSpeechText) {
            elements.currentSpeechText.textContent = text;
        }
        if (elements.speakingPulse) {
            if (isSpeaking) {
                elements.speakingPulse.classList.add('speaking');
            } else {
                elements.speakingPulse.classList.remove('speaking');
            }
        }
    }

    function updateQueueCounters() {
        if (elements.giftQueueCount) {
            elements.giftQueueCount.textContent = STATE.giftQueue.length;
        }
        if (elements.greetQueueCount) {
            elements.greetQueueCount.textContent = STATE.greetQueue.length;
        }
    }

    // ==========================================================================
    // 3. Random Template Generator (Tên hiển thị & Quà)
    // ==========================================================================

    /**
     * Lấy Tên hiển thị (Nickname) TikTok chuẩn thay vì ID
     */
    function getDisplayName(userObj) {
        if (typeof userObj === 'string') return userObj;
        return userObj.nickname || userObj.displayName || userObj.uniqueId || userObj.username || "Người xem";
    }

    /**
     * Phát câu chào ngẫu nhiên cho người xem mới vào live
     */
    function triggerRandomGreeting(userObj) {
        const name = getDisplayName(userObj);
        if (STATE.greetings.length === 0) return;

        // Chọn ngẫu nhiên 1 mẫu câu chào
        const randomIndex = Math.floor(Math.random() * STATE.greetings.length);
        const template = STATE.greetings[randomIndex];
        const speechText = template.replace('{user}', name);

        logEvent('join', `👋 [CHÀO] Người xem vào live: ${name}`);
        enqueueSpeech(speechText, false);
    }

    /**
     * Phát câu cảm ơn tặng quà ngẫu nhiên (ƯU TIÊN CAO - Chỉ đọc tên quà, không đọc x1 x2)
     */
    function triggerRandomGiftThanks(userObj, giftName, giftCount = 1) {
        const name = getDisplayName(userObj);
        if (STATE.giftThanks.length === 0) return;

        // Chọn ngẫu nhiên 1 mẫu câu cảm ơn quà
        const randomIndex = Math.floor(Math.random() * STATE.giftThanks.length);
        const template = STATE.giftThanks[randomIndex];
        
        let speechText = template
            .replace('{user}', name)
            .replace('{gift}', giftName)
            .replace('{count}', giftCount);

        logEvent('gift', `🎁 [GIFT RECEIVED] ${name} sent ${giftName}`);
        enqueueSpeech(speechText, true); // true = High Priority Gift
    }

    // ==========================================================================
    // 4. TTS Voice Selection & Setup (English Preferred)
    // ==========================================================================
    function initVoices() {
        if (!STATE.speechSynthesis) return;

        const populateVoiceList = () => {
            const voices = STATE.speechSynthesis.getVoices();
            elements.voiceSelect.innerHTML = '';

            let enVoice = null;

            voices.forEach(voice => {
                const option = document.createElement('option');
                option.textContent = `${voice.name} (${voice.lang})`;
                option.value = voice.name;
                
                // Ưu tiên chọn giọng đọc Tiếng Anh (en-US, en-GB)
                if (voice.lang.includes('en-US') || voice.lang.includes('en_US')) {
                    option.selected = true;
                    enVoice = voice;
                } else if (!enVoice && (voice.lang.includes('en') || voice.name.includes('English'))) {
                    option.selected = true;
                    enVoice = voice;
                }
                
                elements.voiceSelect.appendChild(option);
            });

            if (enVoice) {
                STATE.selectedVoice = enVoice;
            } else if (voices.length > 0) {
                STATE.selectedVoice = voices[0];
            }
        };

        populateVoiceList();
        if (STATE.speechSynthesis.onvoiceschanged !== undefined) {
            STATE.speechSynthesis.onvoiceschanged = populateVoiceList;
        }
    }

    if (elements.voiceSelect) {
        elements.voiceSelect.addEventListener('change', (e) => {
            const voices = STATE.speechSynthesis.getVoices();
            STATE.selectedVoice = voices.find(v => v.name === e.target.value) || null;
        });
    }

    if (elements.speechRate) {
        elements.speechRate.addEventListener('input', (e) => {
            STATE.speechRate = parseFloat(e.target.value);
            if (elements.rateVal) elements.rateVal.textContent = STATE.speechRate.toFixed(1) + 'x';
        });
    }

    if (elements.speechPitch) {
        elements.speechPitch.addEventListener('input', (e) => {
            STATE.speechPitch = parseFloat(e.target.value);
            if (elements.pitchVal) elements.pitchVal.textContent = STATE.speechPitch.toFixed(1);
        });
    }

    if (elements.speechVolume) {
        elements.speechVolume.addEventListener('input', (e) => {
            STATE.speechVolume = parseFloat(e.target.value);
            if (elements.volumeVal) elements.volumeVal.textContent = Math.round(STATE.speechVolume * 100) + '%';
        });
    }

    if (elements.btnTestVoice) {
        elements.btnTestVoice.addEventListener('click', () => {
            enqueueSpeech("Welcome to the stream! Thank you for joining!", true);
        });
    }

    // ==========================================================================
    // 5. Template Management (Thêm / Xóa Mẫu Câu)
    // ==========================================================================
    function renderGreetings() {
        if (!elements.greetList) return;
        elements.greetList.innerHTML = '';
        STATE.greetings.forEach((text, index) => {
            const li = document.createElement('li');
            li.className = 'template-item';
            li.innerHTML = `
                <span>${text}</span>
                <button class="btn-del" data-index="${index}"><i class="fa-solid fa-trash"></i></button>
            `;
            elements.greetList.appendChild(li);
        });
        localStorage.setItem('tt_greetings_en_v2', JSON.stringify(STATE.greetings));
    }

    function renderGiftThanks() {
        if (!elements.giftList) return;
        elements.giftList.innerHTML = '';
        STATE.giftThanks.forEach((text, index) => {
            const li = document.createElement('li');
            li.className = 'template-item';
            li.innerHTML = `
                <span>${text}</span>
                <button class="btn-del" data-index="${index}"><i class="fa-solid fa-trash"></i></button>
            `;
            elements.giftList.appendChild(li);
        });
        localStorage.setItem('tt_gift_thanks_en_v2', JSON.stringify(STATE.giftThanks));
    }

    if (elements.btnAddGreet && elements.newGreetInput) {
        elements.btnAddGreet.addEventListener('click', () => {
            const text = elements.newGreetInput.value.trim();
            if (text) {
                STATE.greetings.push(text);
                elements.newGreetInput.value = '';
                renderGreetings();
                logEvent('info', `Đã thêm mẫu câu chào: "${text}"`);
            }
        });
    }

    if (elements.greetList) {
        elements.greetList.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-del');
            if (btn) {
                const idx = parseInt(btn.dataset.index);
                STATE.greetings.splice(idx, 1);
                renderGreetings();
            }
        });
    }

    if (elements.btnAddGift && elements.newGiftInput) {
        elements.btnAddGift.addEventListener('click', () => {
            const text = elements.newGiftInput.value.trim();
            if (text) {
                STATE.giftThanks.push(text);
                elements.newGiftInput.value = '';
                renderGiftThanks();
                logEvent('info', `Đã thêm mẫu câu cảm ơn quà: "${text}"`);
            }
        });
    }

    if (elements.giftList) {
        elements.giftList.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-del');
            if (btn) {
                const idx = parseInt(btn.dataset.index);
                STATE.giftThanks.splice(idx, 1);
                renderGiftThanks();
            }
        });
    }

    // ==========================================================================
    // 6. Test Simulator & Event Logger
    // ==========================================================================
    const DEMO_NAMES = [
        "Hoàng Nam", "Ngọc Trinh", "Minh Trí", "Thu Hà", "Anh Tuấn", 
        "Hương Giang", "Thành Đạt", "Phương Thảo", "Bảo Long", "Bích Phương"
    ];

    function getRandomDemoUser() {
        const name = DEMO_NAMES[Math.floor(Math.random() * DEMO_NAMES.length)];
        return {
            nickname: name,
            uniqueId: name.toLowerCase().replace(/\s+/g, '') + '_id'
        };
    }

    if (elements.simJoinBtn) {
        elements.simJoinBtn.addEventListener('click', () => {
            const user = getRandomDemoUser();
            triggerRandomGreeting(user);
        });
    }

    if (elements.simGiftRoseBtn) {
        elements.simGiftRoseBtn.addEventListener('click', () => {
            const user = getRandomDemoUser();
            triggerRandomGiftThanks(user, "Rose", 1);
        });
    }

    if (elements.simGiftHeartBtn) {
        elements.simGiftHeartBtn.addEventListener('click', () => {
            const user = getRandomDemoUser();
            triggerRandomGiftThanks(user, "Finger Heart", 10);
        });
    }

    if (elements.simGiftLionBtn) {
        elements.simGiftLionBtn.addEventListener('click', () => {
            const user = getRandomDemoUser();
            triggerRandomGiftThanks(user, "TikTok Universe", 1);
        });
    }

    function logEvent(type, message) {
        if (!elements.eventLogContainer) return;
        const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const div = document.createElement('div');
        div.className = `log-item ${type}`;
        div.innerHTML = `
            <span class="log-time">${timeStr}</span>
            <span class="log-text">${message}</span>
        `;
        elements.eventLogContainer.prepend(div);
    }

    const btnToggleLogCard = document.getElementById('btnToggleLogCard');
    if (btnToggleLogCard) {
        btnToggleLogCard.addEventListener('click', () => {
            const logContainer = document.getElementById('eventLogContainer');
            const commentFeed = document.getElementById('commentFeedContainer');

            if (!logContainer) return;

            if (logContainer.style.display === 'none') {
                logContainer.style.display = 'block';
                btnToggleLogCard.innerHTML = '<i class="fa-solid fa-eye-slash"></i> Ẩn nhật ký';
                if (commentFeed) commentFeed.style.maxHeight = '280px';
            } else {
                logContainer.style.display = 'none';
                btnToggleLogCard.innerHTML = '<i class="fa-solid fa-eye"></i> Hiện nhật ký';
                if (commentFeed) commentFeed.style.maxHeight = '540px';
            }
        });
    }

    if (elements.btnClearLog) {
        elements.btnClearLog.addEventListener('click', () => {
            if (elements.eventLogContainer) elements.eventLogContainer.innerHTML = '';
            logEvent('info', 'Đã xóa nhật ký sự kiện.');
        });
    }

    // ==========================================================================
    // 7. Real TikTok Live WebSocket Connection Controller
    // ==========================================================================
    let wsSocket = null;

    function connectWebSocketServer() {
        const wsHost = location.hostname || 'localhost';
        const wsUrl = `ws://${wsHost}:8081`;
        
        try {
            wsSocket = new WebSocket(wsUrl);

            wsSocket.onopen = () => {
                logEvent('info', '⚡ Đã kết nối với hệ thống Server TikTok Live.');
            };

            wsSocket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    
                    if (data.type === 'status') {
                        if (data.connected) {
                            STATE.connected = true;
                            elements.connStatusBadge.className = 'badge online';
                            elements.connStatusBadge.innerHTML = '<i class="fa-solid fa-signal"></i> Đang Lắng Nghe Live';
                            
                            // Tự động ẩn khung kết nối (Khoanh Đỏ) để mở rộng không gian hiển thị!
                            const connCard = document.getElementById('connectionCard');
                            const connBanner = document.getElementById('connectedBanner');
                            const connUser = document.getElementById('connectedUsername');
                            
                            if (connCard) connCard.style.display = 'none';
                            if (connBanner) connBanner.style.display = 'flex';
                            if (connUser) connUser.textContent = `@${data.username}`;
                            
                            elements.btnConnect.className = 'btn btn-primary btn-connected';
                            elements.btnConnect.innerHTML = '<i class="fa-solid fa-stop"></i> Dừng Lắng Nghe';
                            logEvent('info', `🟢 ${data.message}`);
                        } else {
                            STATE.connected = false;
                            elements.connStatusBadge.className = 'badge';
                            elements.connStatusBadge.innerHTML = '<i class="fa-solid fa-circle-dot"></i> Ngoại tuyến';
                            
                            const connCard = document.getElementById('connectionCard');
                            const connBanner = document.getElementById('connectedBanner');
                            if (connCard) connCard.style.display = 'flex';
                            if (connBanner) connBanner.style.display = 'none';

                            elements.btnConnect.className = 'btn btn-primary';
                            elements.btnConnect.innerHTML = '<i class="fa-solid fa-play"></i> Bắt Đầu Lắng Nghe Live Thật';
                            logEvent('info', `🔴 ${data.message}`);
                        }
                    } else if (data.type === 'comment') {
                        // SỰ KIỆN THẬT: Bình luận Live & Tự động dịch sang Tiếng Việt
                        renderLiveComment(data);
                    } else if (data.type === 'join') {
                        // SỰ KIỆN THẬT: Người xem vào live
                        triggerRandomGreeting(data.user);
                    } else if (data.type === 'gift') {
                        // SỰ KIỆN THẬT: Tặng quà (ƯU TIÊN CAO)
                        triggerRandomGiftThanks(data.user, data.giftName, data.count);
                    }
                } catch (err) {
                    console.error('Error parsing WebSocket message:', err);
                }
            };

            wsSocket.onclose = () => {
                console.log('WebSocket connection closed. Retrying in 3s...');
                setTimeout(connectWebSocketServer, 3000);
            };

            wsSocket.onerror = (err) => {
                console.error('WebSocket error:', err);
            };
        } catch (e) {
            console.error('Failed to create WebSocket:', e);
        }
    }

    window.handleConnectClick = function() {
        const usernameInput = document.getElementById('tiktokUsername');
        const btnConnect = document.getElementById('btnConnect');
        
        if (!usernameInput || !btnConnect) return;
        
        const username = usernameInput.value.trim();
        if (!username) {
            alert('Vui lòng nhập TikTok Username!');
            return;
        }

        btnConnect.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang Kết Nối...';

        const doSendConnect = () => {
            if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
                if (!STATE.connected) {
                    wsSocket.send(JSON.stringify({
                        action: 'connect',
                        username: username
                    }));
                    logEvent('info', `⏳ Đang gửi kết nối tới TikTok Live THẬT: @${username}...`);
                } else {
                    wsSocket.send(JSON.stringify({
                        action: 'disconnect'
                    }));
                }
            }
        };

        if (!wsSocket || wsSocket.readyState !== WebSocket.OPEN) {
            connectWebSocketServer();
            const checkTimer = setInterval(() => {
                if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
                    clearInterval(checkTimer);
                    doSendConnect();
                }
            }, 300);
            setTimeout(() => clearInterval(checkTimer), 5000);
        } else {
            doSendConnect();
        }
    };

    if (elements.btnConnect) {
        elements.btnConnect.addEventListener('click', window.handleConnectClick);
    }

    const usernameInputElem = document.getElementById('tiktokUsername');
    if (usernameInputElem) {
        usernameInputElem.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                window.handleConnectClick();
            }
        });
    }

    /**
     * Bộ nhận diện câu hỏi & Tự động sinh Đề Xuất Câu Trả Lời Nhanh bằng Tiếng Anh
     */
    function getSmartReplySuggestions(commentText) {
        const textLower = (commentText || '').toLowerCase();
        
        if (textLower.includes('how are you') || textLower.includes('how r u') || textLower.includes('how you doing') || textLower.includes('how u doing')) {
            return [
                "I'm doing great, thank you! How are you?",
                "I'm good, thanks for asking! ❤️",
                "Doing awesome! Welcome to the stream!"
            ];
        }
        
        if (textLower.includes('where are you') || textLower.includes('where r u') || textLower.includes('which country') || textLower.includes('where do you live')) {
            return [
                "I'm from Vietnam! Where are you watching from? 🌍",
                "Greetings from Vietnam! ❤️",
                "I'm streaming from Vietnam! Welcome in!"
            ];
        }

        if (textLower.includes('your name') || textLower.includes('who are you') || textLower.includes('what is your name')) {
            return [
                "Nice to meet you! Thanks for stopping by! 😊",
                "Welcome to my live stream! Glad to meet you!"
            ];
        }

        if (textLower.includes('english') || textLower.includes('speak english')) {
            return [
                "Yes, I speak a little English! Welcome in!",
                "Hello! Yes, glad to chat with you!"
            ];
        }

        if (textLower.includes('say hi') || textLower.includes('shoutout') || textLower.includes('say my name')) {
            return [
                "Big shoutout to you! Thanks for joining the live!",
                "Hello my friend! Sending big love to you! ❤️"
            ];
        }

        if (textLower.includes('?') || textLower.includes('hi') || textLower.includes('hello')) {
            return [
                "Hello! Welcome to the live stream!",
                "Thank you for joining! Hope you enjoy the live! ❤️",
                "Double tap the screen to support, thank you!"
            ];
        }

        return [
            "Thank you so much for commenting! ❤️",
            "Welcome to the stream! Tap the screen to support! 🔥"
        ];
    }

    let lastCommentCache = [];

    /**
     * Hiển thị Bình luận Live thời gian thực, Bản dịch Tiếng Việt & Đề xuất câu trả lời nhanh (Chống Lặp)
     */
    function renderLiveComment(data) {
        const feed = document.getElementById('commentFeedContainer');
        if (!feed) return;

        const name = getDisplayName(data.user);
        const origText = data.comment;
        const commentId = `${name}:${origText}`;

        // Lọc chống hiển thị bình luận lặp trùng trong vòng 5 giây
        const nowTime = Date.now();
        if (lastCommentCache.some(c => c.id === commentId && (nowTime - c.time) < 5000)) {
            return;
        }

        lastCommentCache.push({ id: commentId, time: nowTime });
        if (lastCommentCache.length > 30) lastCommentCache.shift();

        const transText = data.translated;
        const lang = (data.lang || 'auto').toUpperCase();

        const item = document.createElement('div');
        item.className = 'comment-item';
        
        let transHTML = '';
        if (transText && transText !== origText) {
            transHTML = `<div class="comment-trans">🇻🇳 Dịch: ${transText}</div>`;
        }

        const suggestions = getSmartReplySuggestions(origText);
        const chipsHTML = suggestions.map(s => `<button type="button" class="smart-chip-btn" data-reply="${s}">${s}</button>`).join('');

        item.innerHTML = `
            <div class="comment-user">
                💬 ${name} <span class="lang-badge">${lang}</span>
            </div>
            <div class="comment-orig">"${origText}"</div>
            ${transHTML}
            <div class="smart-reply-box">
                <div class="smart-reply-title"><i class="fa-solid fa-lightbulb"></i> Đề xuất câu trả lời:</div>
                <div class="smart-reply-chips">${chipsHTML}</div>
            </div>
        `;

        feed.prepend(item);

        while (feed.children.length > 30) {
            feed.removeChild(feed.lastChild);
        }
    }

    // Sự kiện Click phát câu trả lời từ nút Đề Xuất Trả Lời Nhanh
    const commentFeedElem = document.getElementById('commentFeedContainer');
    if (commentFeedElem) {
        commentFeedElem.addEventListener('click', (e) => {
            const chipBtn = e.target.closest('.smart-chip-btn');
            if (chipBtn) {
                const textToReply = chipBtn.dataset.reply;
                if (textToReply) {
                    enqueueSpeech(textToReply, true);
                    if (navigator.clipboard) {
                        navigator.clipboard.writeText(textToReply).catch(() => {});
                    }
                    logEvent('info', `💡 Trả lời nhanh: "${textToReply}"`);
                    chipBtn.style.background = '#00e676';
                    chipBtn.style.color = '#000';
                    setTimeout(() => {
                        chipBtn.style.background = '';
                        chipBtn.style.color = '';
                    }, 1000);
                }
            }
        });
    }

    // Nút toggle ẩn/hiện khung kết nối (Khoanh Đỏ)
    const btnToggleConnCard = document.getElementById('btnToggleConnCard');
    if (btnToggleConnCard) {
        btnToggleConnCard.addEventListener('click', () => {
            const connCard = document.getElementById('connectionCard');
            if (connCard) {
                if (connCard.style.display === 'none') {
                    connCard.style.display = 'flex';
                } else {
                    connCard.style.display = 'none';
                }
            }
        });
    }

    // Tự động kết nối WebSocket server khi trang mở
    connectWebSocketServer();

    // Initializations
    initVoices();
    renderGreetings();
    renderGiftThanks();
});
