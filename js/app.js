document.addEventListener("DOMContentLoaded", () => {
    // 1. Inisialisasi Ikon Lucide
    lucide.createIcons();

    // 2. Kawalan Navigasi (Tab Switching)
    const tabBtns = document.querySelectorAll('.tab-btn');
    const viewSections = document.querySelectorAll('.view-section');
    const mobileMenu = document.getElementById('mobile-menu');
    const btnMobileMenu = document.getElementById('btn-mobile-menu');
    const menuIcon = document.getElementById('menu-icon');

    function switchTab(targetId) {
        tabBtns.forEach(btn => btn.classList.remove('active'));
        viewSections.forEach(sec => {
            sec.classList.remove('active');
            sec.classList.add('hidden');
        });

        document.querySelectorAll(`.tab-btn[data-target="${targetId}"]`).forEach(btn => {
            btn.classList.add('active');
        });

        const activeView = document.getElementById(`view-${targetId}`);
        if(activeView) {
            activeView.classList.remove('hidden');
            activeView.classList.add('active');
        }

        if(!mobileMenu.classList.contains('hidden')) {
            mobileMenu.classList.add('hidden');
            menuIcon.setAttribute('data-lucide', 'menu');
            lucide.createIcons();
        }
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const target = e.currentTarget.getAttribute('data-target');
            switchTab(target);
        });
    });

    // 3. Kawalan Menu Mudah Alih
    if (btnMobileMenu) {
        btnMobileMenu.addEventListener('click', () => {
            const isHidden = mobileMenu.classList.contains('hidden');
            if(isHidden) {
                mobileMenu.classList.remove('hidden');
                menuIcon.setAttribute('data-lucide', 'x');
            } else {
                mobileMenu.classList.add('hidden');
                menuIcon.setAttribute('data-lucide', 'menu');
            }
            lucide.createIcons();
        });
    }

    // 4. Sistem Geolokasi & Integrasi Maps
    const inputCity = document.getElementById('search-city');
    const btnSearchCity = document.getElementById('btn-search-city');

    // --- INISIALISASI PETA LEAFLET ---
    const defaultLat = -2.5489; 
    const defaultLng = 118.0149;
    let map = null;
    let marker = null;
    
    // Perbaikan: Cek dulu apakah div #map ada di HTML
    const mapElement = document.getElementById('map');
    if (mapElement) {
        map = L.map('map').setView([defaultLat, defaultLng], 5);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);

        // --- LOGIKA DRAG PIN MAPS MANUAL ---
        marker.on('dragend', function (e) {
            const position = marker.getLatLng();
            const lat = position.lat.toFixed(4);
            const lng = position.lng.toFixed(4);
            
            if (typeof fetchWeatherByCoords === "function") {
                fetchWeatherByCoords(lat, lng);
            }
        });

        // --- LOGIKA KLIK PETA ---
        map.on('click', function(e) {
            const lat = e.latlng.lat.toFixed(4);
            const lng = e.latlng.lng.toFixed(4);
            
            marker.setLatLng(e.latlng);
            
            if (typeof fetchWeatherByCoords === "function") {
                fetchWeatherByCoords(lat, lng);
            }
        });
    }

    // Ambil cuaca default walau peta belum dirender
    if (typeof fetchWeatherByCoords === "function") {
        fetchWeatherByCoords(defaultLat, defaultLng);
    }

    // Fungsi mendapatkan lokasi dari GPS Perangkat asli
    function getLocation() {
        if (!navigator.geolocation) {
            alert("Geolokasi tidak didukung oleh browser Anda.");
            return;
        }
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude.toFixed(4);
                const lng = position.coords.longitude.toFixed(4);
                
                if (map !== null && marker !== null) {
                    map.setView([lat, lng], 13);
                    marker.setLatLng([lat, lng]);
                }
                
                if (typeof fetchWeatherByCoords === "function") {
                    fetchWeatherByCoords(lat, lng);
                }
            },
            (error) => {
                console.error(error);
                alert("Gagal memuat GPS otomatis. Pastikan izin lokasi aktif.");
            }
        );
    }

    // --- LOGIKA TOMBOL CARI KOTA KUSTOM ---
    if (btnSearchCity && inputCity) {
        btnSearchCity.addEventListener('click', async () => {
            const cityName = inputCity.value.trim();
            if (!cityName) return alert("Silakan ketik nama kota terlebih dahulu!");

            if (typeof fetchWeatherByCity === "function") {
                const coords = await fetchWeatherByCity(cityName);
                if (coords && map !== null && marker !== null) {
                    map.setView([coords.lat, coords.lon], 11);
                    marker.setLatLng([coords.lat, coords.lon]);
                }
            }
        });

        inputCity.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                btnSearchCity.click();
            }
        });
    }

    // ========================================================
    // 5. LOGIKA POPOVER PILIHAN LOKASI (YANG BARU & BERSIH)
    // ========================================================
    const btnLocation = document.getElementById('btn-location');
    const popover = document.getElementById('location-popover');
    const btnPopoverGps = document.getElementById('btn-popover-gps');
    const btnPopoverManual = document.getElementById('btn-popover-manual');
    const btnMobileLocation = document.getElementById('btn-mobile-location');

    // Klik tombol utama untuk memunculkan dropdown
    if (btnLocation && popover) {
        const newBtnLocation = btnLocation.cloneNode(true);
        btnLocation.parentNode.replaceChild(newBtnLocation, btnLocation);

        newBtnLocation.addEventListener('click', (e) => {
            e.stopPropagation(); 
            popover.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (!popover.contains(e.target) && !newBtnLocation.contains(e.target)) {
                popover.classList.remove('show');
            }
        });
    }

    // Aksi Opsi 1: Lokasi Saat Ini (GPS)
    if (btnPopoverGps) {
        btnPopoverGps.addEventListener('click', () => {
            if (popover) popover.classList.remove('show');
            getLocation();
        });
    }

    // Aksi Opsi 2: Pilih Melalui Maps (Manual)
    if (btnPopoverManual) {
        btnPopoverManual.addEventListener('click', () => {
            if (popover) popover.classList.remove('show');
            const mapContainer = document.getElementById('map'); 
            if (mapContainer) {
                mapContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
                alert("Area Peta belum ditambahkan pada tampilan ini.");
            }
        });
    }

    // Tombol Mobile (Langsung pakai GPS saja supaya gampang)
    if (btnMobileLocation) {
        btnMobileLocation.addEventListener('click', getLocation);
    }

    // ========================================================
    // 6. LOGIKA JAM DIGITAL REAL-TIME
    // ========================================================
    function startLiveClock() {
        const clockElement = document.getElementById('live-clock');
        if (!clockElement) return;

        setInterval(() => {
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const seconds = String(now.getSeconds()).padStart(2, '0');

            clockElement.textContent = `${hours}:${minutes}:${seconds}`;
        }, 1000); 
    }
    
    startLiveClock();
});