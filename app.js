document.addEventListener('DOMContentLoaded', () => {
  // --- State Variables ---
  let currentLang = localStorage.getItem('fm_lang') || null;

  // --- DOM Elements ---
  const langToggle = document.getElementById('lang-toggle');
  const body = document.body;
  const header = document.querySelector('header');
  const mobileToggle = document.getElementById('mobile-toggle');
  const navLinksContainer = document.querySelector('.nav-links');
  const navLinks = document.querySelectorAll('.nav-links a');
  const contactForm = document.getElementById('contact-form');
  const submitBtn = document.getElementById('submit-btn');
  const toast = document.getElementById('success-toast');
  const toastText = document.getElementById('toast-text');
  const introScreen = document.getElementById('intro-screen');
  
  // --- Intro Screen Animation ---
  if (introScreen) {
    setTimeout(() => {
      introScreen.classList.add('hide');
      body.classList.remove('intro-active');
    }, 2500);
  }
  
  // --- Initialize Language ---
  if (!currentLang) {
    const browserLang = navigator.language || navigator.userLanguage;
    currentLang = browserLang.startsWith('ar') ? 'ar' : 'en';
  }
  
  setLanguage(currentLang);

  // --- Language Switching Function ---
  function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('fm_lang', lang);
    
    // Set layout classes and attributes
    if (lang === 'ar') {
      body.className = 'rtl';
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'ar';
      langToggle.innerHTML = '<i class="fas fa-globe"></i> English';
    } else {
      body.className = 'ltr';
      document.documentElement.dir = 'ltr';
      document.documentElement.lang = 'en';
      langToggle.innerHTML = '<i class="fas fa-globe"></i> العربية';
    }
    
    // Translate text nodes using data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (translations[lang] && translations[lang][key]) {
        el.innerHTML = translations[lang][key];
      }
    });

    // Translate placeholder attributes using data-i18n-placeholder
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (translations[lang] && translations[lang][key]) {
        el.setAttribute('placeholder', translations[lang][key]);
      }
    });
  }

  // --- Event Listeners ---
  langToggle.addEventListener('click', () => {
    const nextLang = currentLang === 'en' ? 'ar' : 'en';
    setLanguage(nextLang);
  });

  // Header Scroll Effect
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Mobile Menu Toggle
  mobileToggle.addEventListener('click', () => {
    const isActive = navLinksContainer.classList.toggle('active');
    mobileToggle.innerHTML = isActive ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
  });

  // Close mobile menu when a nav link is clicked
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navLinksContainer.classList.remove('active');
      mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
    });
  });

  // --- Scroll Active Section Link Tracker ---
  const sections = document.querySelectorAll('section');
  window.addEventListener('scroll', () => {
    let currentSectionId = '';
    const scrollPosition = window.scrollY + 100; // Add offset for sticky header

    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      if (scrollPosition >= top && scrollPosition < top + height) {
        currentSectionId = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSectionId}`) {
        link.classList.add('active');
      }
    });
  });

  // --- Form Submission Simulation ---
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${translations[currentLang].formBtnSending}`;

      // Simulate network request
      setTimeout(() => {
        // Show success toast
        toastText.textContent = translations[currentLang].formSuccess;
        toast.classList.add('show');
        
        // Reset button
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        
        // Reset form
        contactForm.reset();
        
        // Hide toast after 4s
        setTimeout(() => {
          toast.classList.remove('show');
        }, 4000);
      }, 1500);
    });
  }

  // --- Scroll Reveal Animation ---
  const revealElements = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target); // Stop observing once revealed
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px' // Trigger slightly before element is fully visible
  });

  revealElements.forEach(el => {
    revealObserver.observe(el);
  });
});
