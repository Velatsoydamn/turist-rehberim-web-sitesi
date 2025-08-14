// Ana modül yapısı
const TuristRehberim = {
    // Temel ayarlar
    config: {
        apiKeys: {
            googleMaps: 'YOUR_GOOGLE_MAPS_API_KEY', // Google Cloud Console'dan alınacak gerçek API anahtarı
            paypal: 'YOUR_PAYPAL_CLIENT_ID',
            stripe: 'YOUR_PUBLISHABLE_KEY',
            facebook: 'YOUR_FACEBOOK_APP_ID',
            apple: 'YOUR_APPLE_CLIENT_ID'
        }
    },

    // Sayfa yüklendiğinde çalışacak fonksiyonlar
    init() {
        this.initHeader();
        this.initNavigation();
        this.initGuideCards();
        this.initSearchBox();
        this.initForms();
        this.initAuthModals();
        this.initMap();
        this.initPaymentMethods();
    },

    // Header işlemleri
    initHeader() {
        window.addEventListener('scroll', () => {
            const header = document.querySelector('header');
            header.style.backgroundColor = window.scrollY > 50 
                ? 'rgba(44, 62, 80, 0.95)' 
                : '#2c3e50';
        });
    },

    // Navigasyon işlemleri
    initNavigation() {
        const sections = document.querySelectorAll('section');
        const navLinks = document.querySelectorAll('nav a');

        window.addEventListener('scroll', () => {
            let current = '';
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                if (pageYOffset >= sectionTop - 60) {
                    current = section.getAttribute('id');
                }
            });

            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href').slice(1) === current) {
                    link.classList.add('active');
                }
            });
        });
    },

    // Rehber kartları işlemleri
    initGuideCards() {
        document.querySelectorAll('.guide-card').forEach(card => {
            card.addEventListener('mouseenter', () => card.style.transform = 'translateY(-10px)');
            card.addEventListener('mouseleave', () => card.style.transform = 'translateY(0)');
        });
    },

    // Arama kutusu işlemleri
    initSearchBox() {
        const searchBox = document.querySelector('.search-box input');
        const searchButton = document.querySelector('.search-box button');

        searchButton.addEventListener('click', () => {
            const searchTerm = searchBox.value.trim();
            if (searchTerm) {
                this.handleSearch(searchTerm);
            } else {
                this.showToast('Lütfen bir arama terimi girin.', 'error');
            }
        });
    },

    // Form işlemleri
    initForms() {
        const tourForm = document.querySelector('.tour-form');
        const contactForm = document.querySelector('.contact-form');

        if (tourForm) {
            tourForm.addEventListener('submit', (e) => this.handleTourForm(e));
        }

        if (contactForm) {
            contactForm.addEventListener('submit', (e) => this.handleContactForm(e));
        }
    },

    // Auth modal işlemleri
    initAuthModals() {
        const loginBtn = document.querySelector('.login-btn');
        const registerBtn = document.querySelector('.register-btn');

        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.createModal('Giriş Yap', this.loginContent));
        }

        if (registerBtn) {
            registerBtn.addEventListener('click', () => this.createModal('Kayıt Ol', this.registerContent));
        }
    },

    // Harita işlemleri
    initMap() {
        if (document.getElementById('map')) {
            this.map = new google.maps.Map(document.getElementById('map'), {
                center: { lat: 41.0082, lng: 28.9784 },
                zoom: 8
            });

            this.directionsService = new google.maps.DirectionsService();
            this.directionsRenderer = new google.maps.DirectionsRenderer({
                map: this.map
            });

            this.initAutocomplete();
            this.initRouteCalculation();
        }
    },

    // Autocomplete işlemleri
    initAutocomplete() {
        const startInput = document.getElementById('start-point');
        const endInput = document.getElementById('end-point');

        if (startInput) {
            this.autocompleteStart = new google.maps.places.Autocomplete(startInput, {
                types: ['geocode']
            });
        }

        if (endInput) {
            this.autocompleteEnd = new google.maps.places.Autocomplete(endInput, {
                types: ['geocode']
            });
        }

        // Waypoint input'larını dinleme
        const addWaypointBtn = document.getElementById('add-waypoint');
        if (addWaypointBtn) {
            addWaypointBtn.addEventListener('click', () => this.addWaypointInput());
        }
    },

    // Rota hesaplama işlemleri
    initRouteCalculation() {
        const calculateBtn = document.getElementById('calculate-route');
        if (calculateBtn) {
            calculateBtn.addEventListener('click', () => this.calculateRoute());
        }
    },

    addWaypointInput() {
        const waypointsContainer = document.getElementById('waypoints-container');
        if (!waypointsContainer) return;

        const waypointDiv = document.createElement('div');
        waypointDiv.className = 'form-group';
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'form-control waypoint-input';
        input.placeholder = 'Ara nokta ekle';
        
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-danger btn-sm mt-2';
        removeBtn.innerHTML = 'Noktayı Kaldır';
        removeBtn.onclick = () => waypointDiv.remove();
        
        waypointDiv.appendChild(input);
        waypointDiv.appendChild(removeBtn);
        waypointsContainer.appendChild(waypointDiv);
        
        // Yeni input için autocomplete
        const autocomplete = new google.maps.places.Autocomplete(input, {
            types: ['geocode']
        });
        
        if (!this.autocompleteWaypoints) {
            this.autocompleteWaypoints = [];
        }
        this.autocompleteWaypoints.push(autocomplete);
    },

    calculateRoute() {
        const start = document.getElementById('start-point')?.value;
        const end = document.getElementById('end-point')?.value;
        const travelMode = document.getElementById('travel-mode')?.value;

        if (!start || !end) {
            this.showToast('Lütfen başlangıç ve bitiş noktalarını girin.', 'error');
            return;
        }
        
        // Waypoint'leri topla
        const waypoints = [];
        document.querySelectorAll('.waypoint-input').forEach(input => {
            if (input.value) {
                waypoints.push({
                    location: input.value,
                    stopover: true
                });
            }
        });

        const request = {
            origin: start,
            destination: end,
            travelMode: google.maps.TravelMode[travelMode?.toUpperCase() || 'DRIVING'],
            waypoints: waypoints
        };

        this.directionsService.route(request, (result, status) => {
            if (status === 'OK') {
                this.directionsRenderer.setDirections(result);
                this.displayRouteInfo(result);
            } else {
                this.showToast('Rota hesaplanamadı. Lütfen geçerli konumlar girin.', 'error');
            }
        });
    },

    displayRouteInfo(result) {
        const route = result.routes[0].legs[0];
        const distance = route.distance.value;
        const duration = route.duration.value;
        
        // Yakıt maliyeti hesaplama (ortalama 7L/100km tüketim ve 30TL/L yakıt fiyatı)
        const fuelCost = (distance / 100) * 7 * 30;
        
        const routeDetails = document.getElementById('route-details');
        if (routeDetails) {
            routeDetails.innerHTML = `
                <h3>Rota Bilgileri</h3>
                <p><i class="fas fa-road"></i> Toplam Mesafe: ${(distance / 1000).toFixed(2)} km</p>
                <p><i class="fas fa-clock"></i> Tahmini Süre: ${Math.round(duration / 60)} dakika</p>
                <p><i class="fas fa-gas-pump"></i> Yakıt Maliyeti: ${fuelCost.toFixed(2)} TL</p>
            `;
        }
    },

    // Ödeme işlemleri
    initPaymentMethods() {
        if (document.querySelector('.payment-methods')) {
            document.querySelectorAll('.payment-icons i').forEach(icon => {
                icon.addEventListener('click', () => {
                    const method = icon.getAttribute('title');
                    this.handlePaymentMethod(method);
                });
            });
        }
    },

    // Yardımcı fonksiyonlar
    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => toast.remove(), 3000);
    },

    createModal(title, content) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close">&times;</span>
                <h2>${title}</h2>
                ${content}
            </div>
        `;
        
        document.body.appendChild(modal);
        
        const closeBtn = modal.querySelector('.close');
        closeBtn.onclick = () => modal.remove();
        
        window.onclick = (event) => {
            if (event.target == modal) modal.remove();
        }
    }
};

// Sayfa yüklendiğinde uygulamayı başlat
document.addEventListener('DOMContentLoaded', () => {
    TuristRehberim.init();
}); 