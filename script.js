document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const openMenuBtn = document.getElementById('openMenuBtn');
    const coverSection = document.getElementById('coverSection');
    const bookletContainer = document.getElementById('bookletContainer');
    const currentPageSpan = document.getElementById('currentPage');
    const bookPages = document.querySelectorAll('.book-page');
    
    // Page Flip Sound
    const pageFlipSound = document.getElementById('pageFlipSound');
    const decorationsContainer = document.getElementById('decorationsContainer');
    
    // Page state
    let currentPage = 1;
    const totalPages = bookPages.length;

    // Start background decorations immediately
    startDecorations();

    // Sound player helper
    function playPageFlipSound() {
        if (!pageFlipSound) return;
        pageFlipSound.currentTime = 0;
        pageFlipSound.play().catch(err => {
            console.log("Audio play blocked by browser policy. Interaction needed.", err);
        });
    }

    // 1. OPEN MENU BUTTON HANDLER
    openMenuBtn.addEventListener('click', () => {
        coverSection.classList.remove('active');
        // Small delay for fade transition
        setTimeout(() => {
            coverSection.classList.add('hidden');
            bookletContainer.classList.remove('hidden');
            playPageFlipSound(); // Play flip sound on opening the menu!
        }, 300);
    });

    // 2. PAGE NAVIGATION HANDLERS (SWIPE/DRAG WITH snapping & sound)
    function updatePages(direction) {
        const pagesContainer = document.getElementById('bookPagesContainer');
        if (direction === 'next') {
            pagesContainer.classList.add('slide-forward');
            pagesContainer.classList.remove('slide-backward');
        } else if (direction === 'prev') {
            pagesContainer.classList.add('slide-backward');
            pagesContainer.classList.remove('slide-forward');
        }

        bookPages.forEach(page => {
            const pageNum = parseInt(page.getAttribute('data-page'));
            
            // Clean up any inline styles left over from real-time dragging
            page.style.transform = '';
            page.style.opacity = '';
            page.style.transition = '';

            if (page.classList.contains('active') && pageNum !== currentPage) {
                // This page is sliding out
                page.classList.remove('active');
                page.classList.add('slide-out');
                
                // Remove slide-out class after transition completes
                setTimeout(() => {
                    page.classList.remove('slide-out');
                }, 500);
            } else if (pageNum === currentPage) {
                page.classList.add('active');
            } else {
                page.classList.remove('active');
            }
        });

        if (currentPageSpan) {
            currentPageSpan.textContent = currentPage;
        }
    }

    function navigateForward() {
        if (currentPage < totalPages) {
            currentPage++;
            playPageFlipSound(); // Play crisp page turn sound
            updatePages('next');
        }
    }

    function navigateBackward() {
        if (currentPage > 1) {
            currentPage--;
            playPageFlipSound(); // Play crisp page turn sound
            updatePages('prev');
        }
    }

    // 3. INTERACTIVE REAL-TIME DRAG & SWIPE ENGINE
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let deltaX = 0;
    let deltaY = 0;
    let activePageElement = null;
    const bookPagesContainer = document.getElementById('bookPagesContainer');

    // Drag starts
    function dragStart(e) {
        // Prevent action on interactive buttons/game items
        if (e.target.closest('button, .order-option, .candle, .wax-seal, .close-letter-btn')) return;
        
        isDragging = true;
        activePageElement = document.querySelector('.book-page.active');
        
        const clientX = e.clientX || (e.touches ? e.touches[0].clientX : 0);
        const clientY = e.clientY || (e.touches ? e.touches[0].clientY : 0);
        
        startX = clientX;
        startY = clientY;
        deltaX = 0;
        deltaY = 0;

        if (activePageElement) {
            // Disable animations temporarily during drag tracking
            activePageElement.style.transition = 'none';
        }
    }

    // Dragging action (moves elements dynamically)
    function dragMove(e) {
        if (!isDragging || !activePageElement) return;

        const clientX = e.clientX || (e.touches ? e.touches[0].clientX : 0);
        const clientY = e.clientY || (e.touches ? e.touches[0].clientY : 0);

        deltaX = clientX - startX;
        deltaY = clientY - startY;

        // If vertical drag is dominant, assume user is scrolling and don't track page drag
        if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 10) {
            // Restore styles and cancel dragging
            isDragging = false;
            activePageElement.style.transition = '';
            activePageElement.style.transform = '';
            activePageElement.style.opacity = '';
            activePageElement = null;
            return;
        }

        // Prevent standard touch scrolling if horizontally dragging
        if (e.cancelable) {
            e.preventDefault();
        }

        // Apply interactive translation + rotation + fade out proportional to drag distance
        const screenWidth = window.innerWidth;
        const dragPercentage = Math.abs(deltaX) / (screenWidth * 0.6);
        const opacityValue = Math.max(0.3, 1 - dragPercentage);
        const rotateAngle = deltaX * 0.03; // Slight rotation as it drags

        activePageElement.style.transform = `translateX(${deltaX}px) rotate(${rotateAngle}deg) scale(${1 - dragPercentage * 0.05})`;
        activePageElement.style.opacity = opacityValue;
    }

    // Drag ends (snaps to place or resets)
    function dragEnd() {
        if (!isDragging || !activePageElement) return;
        isDragging = false;

        // Restore transitions
        activePageElement.style.transition = 'opacity 0.4s cubic-bezier(0.25, 1, 0.5, 1), transform 0.4s cubic-bezier(0.25, 1, 0.5, 1)';

        const threshold = 80; // drag threshold in pixels to flip page

        if (deltaX < -threshold) {
            // Dragged left -> Next Page
            if (currentPage < totalPages) {
                navigateForward();
            } else {
                // Bounce back if on last page
                bounceBack();
            }
        } else if (deltaX > threshold) {
            // Dragged right -> Previous Page
            if (currentPage > 1) {
                navigateBackward();
            } else {
                // Bounce back if on first page
                bounceBack();
            }
        } else {
            // Didn't drag far enough -> Bounce back to center
            bounceBack();
        }

        activePageElement = null;
    }

    function bounceBack() {
        if (!activePageElement) return;
        activePageElement.style.transform = '';
        activePageElement.style.opacity = '';
    }

    // Bind touch event listeners
    bookPagesContainer.addEventListener('touchstart', dragStart, { passive: true });
    bookPagesContainer.addEventListener('touchmove', dragMove, { passive: false });
    bookPagesContainer.addEventListener('touchend', dragEnd);

    // Bind mouse event listeners for desktop
    bookPagesContainer.addEventListener('mousedown', dragStart);
    window.addEventListener('mousemove', dragMove);
    window.addEventListener('mouseup', dragEnd);


    // 4. BACKGROUND FLOATING DECORATIONS
    const emojis = ['🍛', '🌯', '🍗', '🥞', '🧁', '🍕', '🍟', '❤️', '💖', '✨', '🎈', '🎁', '🎂', '🎉', '🥂'];
    
    function startDecorations() {
        setInterval(() => {
            if (document.hidden) return; // Don't run when tab is inactive
            
            const item = document.createElement('div');
            item.classList.add('floating-item');
            
            const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
            const randomLeft = Math.random() * 100; // percentage
            const randomSize = Math.random() * (2.2 - 1.0) + 1.0; // scale between 1rem and 2.2rem
            const randomDuration = Math.random() * (20 - 10) + 10; // 10s to 20s
            
            item.textContent = randomEmoji;
            item.style.left = `${randomLeft}vw`;
            item.style.fontSize = `${randomSize}rem`;
            item.style.animationDuration = `${randomDuration}s`;
            
            decorationsContainer.appendChild(item);
            
            setTimeout(() => {
                item.remove();
            }, randomDuration * 1000);
        }, 1500);
    }


    // 5. PAGE 2: FOOD COMPARISONS HOVER HANDLERS
    const menuItems = document.querySelectorAll('.menu-item[data-food]');
    const foodCards = document.querySelectorAll('.food-card');

    menuItems.forEach(item => {
        item.addEventListener('mouseenter', () => {
            const foodType = item.getAttribute('data-food');
            
            // Deactivate all cards
            foodCards.forEach(card => card.classList.remove('active'));
            
            // Activate selected card
            const targetCard = document.getElementById(`card-${foodType}`);
            if (targetCard) {
                targetCard.classList.add('active');
            }
        });
    });

    // 6. PAGE 3: INTERACTIVE ORDER REACTOR GAME
    const orderOptions = document.querySelectorAll('.order-option');
    const joyReactionPhoto = document.getElementById('joyReactionPhoto');
    const dishBubble = document.getElementById('dishBubble');
    const bubbleText = dishBubble.querySelector('.bubble-text');

    const reactionQuotes = {
        'biryani': '"YAY! Double Chicken Biryani is here! No talking for the next 20 minutes, baccha is eating!" 🍛😍',
        'elaichi': '"WHO PUT ELAICHI IN MY BIRYANI?! Absolute betrayal! Emergency operation to remove it!" 😱❌',
        'waiting': '"Where is my food? Staring blankly at the kitchen door until Biryani arrives..." ⏳👀',
        'feast': '"Oh my god! Facepalm! So much food — roasted chicken, pizza, chutney... Where do I start?!" 🍕🍗😍',
        'dessert_scan': '"Deep concentration mode... Sona is carefully selecting the sweet finale from the menu book!" 🍨✨'
    };

    orderOptions.forEach(option => {
        option.addEventListener('click', () => {
            // Deactivate all order options
            orderOptions.forEach(opt => opt.classList.remove('active'));
            // Activate current
            option.classList.add('active');

            const reaction = option.getAttribute('data-reaction');
            const targetPhoto = option.getAttribute('data-photo');

            // 1. Update Speech Bubble Quote
            if (reactionQuotes[reaction]) {
                bubbleText.innerHTML = reactionQuotes[reaction];
            }

            // 2. Animate photo change
            if (joyReactionPhoto && targetPhoto) {
                joyReactionPhoto.style.opacity = '0';
                setTimeout(() => {
                    joyReactionPhoto.src = targetPhoto;
                    joyReactionPhoto.style.opacity = '1';
                }, 150);
            }

            // Sparkles effect
            createSparklesAroundFrame();
        });
    });

    // Sparkle effect
    function createSparklesAroundFrame() {
        const frame = document.querySelector('.reactor-display .ornate-frame');
        if (!frame) return;
        for (let i = 0; i < 5; i++) {
            const sparkle = document.createElement('div');
            sparkle.innerHTML = '✨';
            sparkle.style.position = 'absolute';
            sparkle.style.color = 'var(--gold-light)';
            sparkle.style.fontSize = `${Math.random() * 0.8 + 0.8}rem`;
            sparkle.style.left = `${Math.random() * 100}%`;
            sparkle.style.top = `${Math.random() * 100}%`;
            sparkle.style.pointerEvents = 'none';
            sparkle.style.animation = 'pulse 1s forwards';
            frame.appendChild(sparkle);
            setTimeout(() => sparkle.remove(), 1000);
        }
    }

    // 7. PAGE 4: INTERACTIVE CAKE CANDLES & ENVELOPE UNLOCK
    const candles = document.querySelectorAll('.candle');
    const envelope = document.getElementById('envelope');
    const envelopeContainer = document.getElementById('envelopeContainer');
    const loveLetter = document.getElementById('loveLetter');
    const closeLetterBtn = document.getElementById('closeLetterBtn');
    const waxSeal = document.getElementById('waxSeal');
    
    let blownOutCount = 0;

    envelope.classList.add('disabled');

    candles.forEach(candle => {
        candle.addEventListener('click', () => {
            if (candle.classList.contains('active')) {
                candle.classList.remove('active');
                candle.classList.add('blown-out');
                blownOutCount++;

                // Sparkle particles when blown
                createSmokeSmoke(candle);

                if (blownOutCount === candles.length) {
                    unlockEnvelope();
                }
            }
        });
    });

    function createSmokeSmoke(candleElement) {
        const smoke = document.createElement('div');
        smoke.style.position = 'absolute';
        smoke.style.width = '6px';
        smoke.style.height = '6px';
        smoke.style.background = 'rgba(255, 255, 255, 0.6)';
        smoke.style.borderRadius = '50%';
        smoke.style.top = '-20px';
        smoke.style.left = '1px';
        smoke.style.animation = 'floatUp 1.2s forwards ease-out';
        candleElement.appendChild(smoke);
        setTimeout(() => smoke.remove(), 1200);
    }

    function unlockEnvelope() {
        envelope.classList.remove('disabled');
        const note = envelopeContainer.querySelector('.envelope-note');
        note.innerHTML = '<span style="color:#70e000; font-weight:700;"><i class="fas fa-unlock"></i> Unlocked!</span> Click the heart seal to open your special birthday letter!';
        note.style.animation = 'pulse 1.5s infinite';

        startConfetti();
        setTimeout(stopConfetti, 3500);
    }

    waxSeal.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!envelope.classList.contains('disabled')) {
            loveLetter.classList.remove('hidden');
            startConfetti();
        }
    });

    closeLetterBtn.addEventListener('click', () => {
        loveLetter.classList.add('hidden');
        stopConfetti();
    });

    // 8. CUSTOM CONFETTI ENGINE
    const canvas = document.getElementById('confettiCanvas');
    const ctx = canvas.getContext('2d');
    
    let confettiActive = false;
    let confetti = [];
    const confettiColors = ['#f4a261', '#e76f51', '#2a9d8f', '#e9c46a', '#e63946', '#ffffff', '#d4af37'];
    
    function resizeCanvas() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    class ConfettiParticle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height - canvas.height;
            this.size = Math.random() * 8 + 5;
            this.color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
            this.speedX = Math.random() * 3 - 1.5;
            this.speedY = Math.random() * 3 + 2;
            this.rotation = Math.random() * 360;
            this.rotationSpeed = Math.random() * 4 - 2;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.rotation += this.rotationSpeed;

            if (this.y > canvas.height) {
                this.y = -20;
                this.x = Math.random() * canvas.width;
            }
        }

        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate((this.rotation * Math.PI) / 180);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
            ctx.restore();
        }
    }

    function initConfetti() {
        confetti = [];
        for (let i = 0; i < 120; i++) {
            confetti.push(new ConfettiParticle());
        }
    }

    function animateConfetti() {
        if (!confettiActive) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        confetti.forEach(particle => {
            particle.update();
            particle.draw();
        });
        
        requestAnimationFrame(animateConfetti);
    }

    function startConfetti() {
        if (!canvas) return;
        canvas.classList.add('active');
        confettiActive = true;
        initConfetti();
        animateConfetti();
    }

    function stopConfetti() {
        confettiActive = false;
        if (!canvas) return;
        canvas.classList.remove('active');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
});
