/* ============================================
   VEXTA Landing Page - JavaScript
   ============================================ */

// Detect current language from page
function getCurrentLanguage() {
    const htmlLang = document.documentElement.lang;
    return htmlLang === 'en' ? 'en' : 'es';
}

// Translations for form messages
const translations = {
    es: {
        validationError: 'Por favor, complete todos los campos.',
        emailError: 'Por favor, ingrese un email válido.',
        sendingText: 'Enviando...',
        successMessage: '¡Gracias! Nos pondremos en contacto contigo pronto.',
        errorMessage: 'Hubo un error al enviar el formulario. Por favor, intenta nuevamente o contáctanos por WhatsApp.'
    },
    en: {
        validationError: 'Please, complete all fields.',
        emailError: 'Please, enter a valid email.',
        sendingText: 'Sending...',
        successMessage: 'Thank you! We will contact you soon.',
        errorMessage: 'There was an error sending the form. Please try again or contact us via WhatsApp.'
    }
};

document.addEventListener('DOMContentLoaded', function() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Mobile Menu Toggle
    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function() {
            menuToggle.classList.toggle('active');
            navLinks.classList.toggle('active');
        });

        // Close menu when clicking on a link
        const navLinkItems = navLinks.querySelectorAll('.nav-link');
        navLinkItems.forEach(link => {
            link.addEventListener('click', function() {
                menuToggle.classList.remove('active');
                navLinks.classList.remove('active');
            });
        });
    }

    // Smooth Scroll for Anchor Links (enhanced)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: reduceMotion ? 'auto' : 'smooth'
                });
            }
        });
    });

    // Header Scroll Effect
    const header = document.querySelector('.header');
    let lastScrollY = window.scrollY;

    function handleScroll() {
        const currentScrollY = window.scrollY;
        
        // Add/remove background blur intensity based on scroll
        if (currentScrollY > 50) {
            header.style.background = 'rgba(15, 23, 42, 0.98)';
        } else {
            header.style.background = 'rgba(15, 23, 42, 0.9)';
        }

        lastScrollY = currentScrollY;

    }

    window.addEventListener('scroll', handleScroll, { passive: true });

    // Form Handling
    const contactForm = document.getElementById('contactForm');
    const currentLang = getCurrentLanguage();
    const t = translations[currentLang];

    if (contactForm) {
        // A module without its own page links to the form: the reason comes
        // chosen, and the module travels in a hidden field.
        const reason = document.getElementById('solucion');
        const moduleField = contactForm.querySelector('input[name="modulo"]');
        function chooseModule(module) {
            reason.value = 'modules';
            if (moduleField) moduleField.value = module;
        }
        // The platform's module list links here too, naming the module in
        // utm_content. Only a module this page links to the form is taken.
        const params = new URLSearchParams(window.location.search);
        const fromPlatform = params.get('utm_campaign') === 'hub_modulos' ? params.get('utm_content') : null;
        document.querySelectorAll('a.module-link[data-module]').forEach(function(link) {
            link.addEventListener('click', function() {
                chooseModule(link.dataset.module);
            });
            if (link.dataset.module === fromPlatform) chooseModule(fromPlatform);
        });
        reason.addEventListener('change', function() {
            if (moduleField && reason.value !== 'modules') moduleField.value = '';
        });

        contactForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Remove any existing messages
            const existingMessage = contactForm.querySelector('.form-success, .form-error');
            if (existingMessage) {
                existingMessage.remove();
            }

            // Get form data
            const formData = {
                nombre: document.getElementById('nombre').value.trim(),
                email: document.getElementById('email').value.trim(),
                solucion: document.getElementById('solucion').value
            };

            // Basic validation
            if (!formData.nombre || !formData.email || !formData.solucion) {
                showFormMessage(contactForm, t.validationError, 'error');
                return;
            }

            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
                showFormMessage(contactForm, t.emailError, 'error');
                return;
            }

            // Show loading state
            const submitBtn = contactForm.querySelector('.btn-submit');
            const originalText = submitBtn.textContent;
            submitBtn.innerHTML = '<span class="spinner"></span> ' + t.sendingText;
            submitBtn.disabled = true;

            try {
                // ============================================
                // ENVÍO DE FORMULARIO A NETLIFY (AJAX)
                // ============================================
                const formDataObj = new FormData(contactForm);

                // Add hidden field for language tracking
                formDataObj.set('site_language', currentLang);

                const response = await fetch('/', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams(formDataObj).toString()
                });

                if (response.ok) {
                    // analytics.js counts it as a lead; only the module goes, never name or email.
                    document.dispatchEvent(new CustomEvent('vexta:lead', {
                        detail: { module: formData.solucion, language: currentLang }
                    }));
                    showFormMessage(contactForm, t.successMessage, 'success');
                    contactForm.reset();
                } else {
                    throw new Error('Error en el servidor de Netlify');
                }

            } catch (error) {
                console.error('Error al enviar formulario:', error);

                // Mensaje de error más descriptivo
                showFormMessage(
                    contactForm,
                    t.errorMessage,
                    'error'
                );
            } finally {
                // Restore button state
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Helper function to show form messages
    function showFormMessage(form, message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = type === 'success' ? 'form-success' : 'form-error';
        messageDiv.textContent = message;
        form.appendChild(messageDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }

    // Active Navigation Link on Scroll
    const sections = document.querySelectorAll('section[id]');
    const navItems = document.querySelectorAll('.nav-link[href^="#"]');

    function updateActiveNav() {
        const scrollPos = window.scrollY + 100;

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');

            if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
                navItems.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }

    window.addEventListener('scroll', updateActiveNav, { passive: true });

    // Very subtle parallax effect on background
    const bgParallax = document.getElementById('bgParallax');
    if (bgParallax && !reduceMotion) {
        function applyBgParallax() {
            const scrolled = window.pageYOffset || document.documentElement.scrollTop;
            // Negative speed so background moves UP when scrolling down
            // This prevents white space from appearing at the top
            const speed = -0.02;
            bgParallax.style.transform = `translateY(${scrolled * speed}px)`;
        }
        window.addEventListener('scroll', applyBgParallax, { passive: true });
        applyBgParallax(); // Initial position
    }

    console.log('VEXTA Landing Page loaded successfully');
});

// Utility function for throttling (if needed)
function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}


// Product screenshots open full size in a modal dialog. The buttons and the
// dialog are created here, so without JavaScript the images simply stay put.
document.addEventListener('DOMContentLoaded', function() {
    const images = document.querySelectorAll('.product-shot img');
    if (!images.length || !('showModal' in HTMLDialogElement.prototype)) return;

    const en = getCurrentLanguage() === 'en';
    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('closedby', 'any');
    dialog.innerHTML = '<form method="dialog"><button class="lightbox-close" aria-label="' +
        (en ? 'Close' : 'Cerrar') + '"><span aria-hidden="true">×</span></button></form><img alt="">';
    document.body.append(dialog);
    const big = dialog.querySelector('img');

    // Safari has no closedby yet: close on a press and release outside the image.
    if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = function(e) {
            const r = big.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', function(e) { pressedOutside = outside(e) && e.target !== dialog.querySelector('.lightbox-close'); });
        dialog.addEventListener('pointerup', function(e) { if (pressedOutside && outside(e)) dialog.close(); });
    }
    dialog.addEventListener('close', function() {
        big.removeAttribute('src');
        if (document.fullscreenElement) document.exitFullscreen().catch(function() {});
    });
    // Full screen on a phone, the dialog fills it, so light dismiss never sees
    // a press outside it: a tap on its empty area closes it instead.
    dialog.addEventListener('click', function(e) { if (e.target === dialog) dialog.close(); });
    // Leaving full screen (Android's back gesture does it first) closes the image
    // too, unless it is this script leaving it because the lock was refused.
    let leavingOnPurpose = false;
    document.addEventListener('fullscreenchange', function() {
        if (document.fullscreenElement) return;
        if (!leavingOnPurpose && dialog.open) dialog.close();
        leavingOnPurpose = false;
    });

    // A landscape screenshot on a phone held upright is shown full screen with
    // the screen itself locked to landscape, where the browser allows it
    // (Chrome on Android). The image is never turned by CSS: the system would
    // turn it a second time when the visitor turns the phone to read it.
    // Elsewhere (iPhone, desktop) it opens as is, and turning the phone just
    // gives it more room.
    const phoneUpright = window.matchMedia('(orientation: portrait) and (max-width: 768px)');
    function showLandscape() {
        const page = document.documentElement;
        if (!phoneUpright.matches || !page.requestFullscreen || !screen.orientation || !screen.orientation.lock) return;
        // The page goes full screen, not the dialog: Chrome refuses a <dialog>.
        page.requestFullscreen({ navigationUI: 'hide' })
            .then(function() { return screen.orientation.lock('landscape'); })
            .catch(function() {
                if (!document.fullscreenElement) return;
                leavingOnPurpose = true;
                document.exitFullscreen().catch(function() { leavingOnPurpose = false; });
            });
    }

    images.forEach(function(img) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'product-zoom';
        button.setAttribute('aria-label', (en ? 'Enlarge: ' : 'Ampliar: ') + img.alt);
        img.replaceWith(button);
        button.append(img);
        button.addEventListener('click', function() {
            const sources = (img.getAttribute('srcset') || '').split(',').map(function(s) { return s.trim().split(/\s+/)[0]; }).filter(Boolean);
            big.src = sources.length ? sources[sources.length - 1] : img.currentSrc || img.src;
            big.alt = img.alt;
            dialog.setAttribute('aria-label', img.alt);
            dialog.showModal();
            if (Number(img.getAttribute('width')) > Number(img.getAttribute('height'))) showLandscape();
        });
    });
});

// Findings carousel: advances on its own, pauses on hover, focus, an open lightbox,
// when off screen or when the visitor pauses it. Under reduced motion it jumps without
// the smooth scroll (see styles.css) and waits longer between slides.
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.findings').forEach(function(root) {
        const track = root.querySelector('.findings-track');
        const items = Array.from(track.children);
        const toggle = root.querySelector('[data-findings="toggle"]');
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        let stopped = false;
        let hovered = false, focused = false, visible = false;

        const current = function() {
            const x = track.scrollLeft + 4;
            let i = 0;
            items.forEach(function(li, k) { if (li.offsetLeft <= x) i = k; });
            return i;
        };
        const atEnd = function() { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
        const go = function(step) {
            let i = current() + step;
            if (step > 0 && atEnd()) i = 0;
            if (i < 0) i = items.length - 1;
            track.scrollTo({ left: items[Math.min(i, items.length - 1)].offsetLeft });
        };
        const label = function() {
            toggle.setAttribute('aria-label', stopped ? toggle.dataset.labelPlay : toggle.dataset.labelPause);
            toggle.firstElementChild.textContent = stopped ? '▶' : '❚❚';
        };

        root.querySelector('[data-findings="prev"]').addEventListener('click', function() { go(-1); });
        root.querySelector('[data-findings="next"]').addEventListener('click', function() { go(1); });
        toggle.addEventListener('click', function() { stopped = !stopped; label(); });
        root.addEventListener('pointerenter', function() { hovered = true; });
        root.addEventListener('pointerleave', function() { hovered = false; });
        root.addEventListener('focusin', function() { focused = true; });
        root.addEventListener('focusout', function(e) { if (!root.contains(e.relatedTarget)) focused = false; });
        new IntersectionObserver(function(entries) { visible = entries[0].isIntersecting; }, { threshold: 0.4 }).observe(track);
        label();

        setInterval(function() {
            if (stopped || hovered || focused || !visible || document.hidden || document.querySelector('dialog[open]')) return;
            go(1);
        }, reduce.matches ? 6000 : 4000);
    });
});

// Inspections IQ "Cómo funciona": a scroll story. The four cards become text
// beside a fixed stage that shows the active step's picture and a rail of the
// steps; the step nearest the middle of the screen is the active one. Built
// here, so without JavaScript the cards stay as they are.
document.addEventListener('DOMContentLoaded', function() {
    const list = document.querySelector('#como-funciona .flow-steps');
    if (!list || !('IntersectionObserver' in window)) return;
    const steps = Array.from(list.children);
    const en = getCurrentLanguage() === 'en';
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const phone = window.matchMedia('(max-width: 768px)');

    const story = document.createElement('div');
    story.className = 'flow-story';
    const stage = document.createElement('div');
    stage.className = 'flow-stage';
    const rail = document.createElement('nav');
    rail.className = 'flow-rail';
    rail.setAttribute('aria-label', en ? 'Stages of the flow' : 'Etapas del flujo');
    const frame = document.createElement('div');
    frame.className = 'flow-frame';
    const gear = document.createElement('p');
    gear.className = 'flow-frame-gear';
    gear.setAttribute('aria-hidden', 'true');
    const count = document.createElement('p');
    count.className = 'flow-count';
    count.setAttribute('aria-hidden', 'true');

    const dots = [], links = [], pictures = [];
    steps.forEach(function(step, i) {
        const title = step.querySelector('h3').textContent;
        const cell = document.createElement('div');
        cell.className = 'flow-rail-step';
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'flow-rail-dot';
        dot.textContent = String(i + 1).padStart(2, '0');
        dot.setAttribute('aria-label', (en ? 'Stage ' : 'Etapa ') + (i + 1) + ': ' + title);
        dot.addEventListener('click', function() {
            // On a phone the stage covers the top of the screen: the step goes just under it.
            // 80 is the fixed header's height (styles.css).
            const top = step.getBoundingClientRect().top + window.scrollY;
            const target = phone.matches
                ? top - 80 - stage.offsetHeight - 16
                : top - (window.innerHeight - step.offsetHeight) / 2;
            window.scrollTo({ top: target, behavior: still.matches ? 'auto' : 'smooth' });
            show(i);
        });
        cell.append(dot);
        dots.push(dot);
        if (step.dataset.link) {
            const link = document.createElement('span');
            link.className = 'flow-rail-link';
            link.setAttribute('aria-hidden', 'true');
            link.innerHTML = '<span class="flow-rail-label"></span><span class="flow-rail-packet"></span>';
            link.firstChild.textContent = step.dataset.link;
            cell.append(link);
            links.push(link);
        }
        rail.append(cell);
        const picture = step.querySelector('.flow-img').cloneNode();
        picture.removeAttribute('class');
        picture.loading = i === 0 ? 'eager' : 'lazy';
        frame.append(picture);
        pictures.push(picture);
    });
    frame.append(gear);
    stage.append(rail, frame, count);
    list.parentNode.insertBefore(story, list);
    story.append(stage, list);

    let active = -1;
    function show(i) {
        if (i === active) return;
        active = i;
        steps.forEach(function(step, j) { step.classList.toggle('is-active', j === i); });
        pictures.forEach(function(picture, j) { picture.classList.toggle('is-active', j === i); });
        dots.forEach(function(dot, j) {
            dot.classList.toggle('is-done', j < i);
            if (j === i) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current');
        });
        links.forEach(function(link, j) {
            link.classList.toggle('is-done', j < i);
            link.classList.toggle('is-moving', j === i);
        });
        gear.textContent = steps[i].querySelector('.flow-gear').textContent;
        count.textContent = (en ? 'Stage ' : 'Etapa ') + (i + 1) + (en ? ' of ' : ' de ') + steps.length;
    }
    show(0);

    // The active step is the one crossing a thin band at the middle of the screen.
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) show(steps.indexOf(entry.target));
        });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function(step) { observer.observe(step); });
});
