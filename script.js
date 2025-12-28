document.addEventListener('DOMContentLoaded', () => {
    // Zgoda na powiadomienia
    if (Notification.permission === 'default') {
        Notification.requestPermission();
    }

    // Inicjalizacja mapy
    const map = L.map('map').setView([52.2297, 21.0122], 13); // domyślnie Warszawa
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    let marker = null;

    // Przycisk "Moja lokalizacja"
    document.getElementById('locationBtn').addEventListener('click', () => {
        navigator.geolocation.getCurrentPosition(pos => {
            const { latitude, longitude } = pos.coords;
            document.getElementById('coords').textContent = 
                `Współrzędne: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

            map.setView([latitude, longitude], 15);
            if (marker) marker.remove();
            marker = L.marker([latitude, longitude]).addTo(map)
                .bindPopup('Tu jesteś!').openPopup();
        }, err => {
            alert('Nie udało się pobrać lokalizacji: ' + err.message);
        });
    });

    // Przycisk "Pobierz mapę i utwórz puzzle"
    document.getElementById('downloadBtn').addEventListener('click', () => {
        // Mała przerwa, żeby mapa się w pełni wyrenderowała
        setTimeout(() => {
            leafletImage(map, function(err, canvas) {
                if (err) {
                    alert('Błąd podczas eksportu mapy: ' + err);
                    return;
                }
                const imageSrc = canvas.toDataURL('image/png');
                createPuzzle(imageSrc);
            });
        }, 1000);
    });

    function createPuzzle(imageSrc) {
        const board = document.getElementById('puzzle-board');
        const table = document.getElementById('table-area');
        board.innerHTML = '';
        table.innerHTML = '';

        // 16 slotów na planszy
        for (let i = 0; i < 16; i++) {
            const row = Math.floor(i / 4);
            const col = i % 4;
            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.dataset.row = row;
            slot.dataset.col = col;
            board.appendChild(slot);
        }

        // Mieszane pozycje
        const positions = [];
        for (let i = 0; i < 16; i++) positions.push({ row: Math.floor(i / 4), col: i % 4 });
        const shuffled = [...positions].sort(() => Math.random() - 0.5);

        // Tworzenie kawałków puzzli
        shuffled.forEach(pos => {
            const piece = document.createElement('div');
            piece.className = 'puzzle-piece';
            piece.draggable = true;
            piece.dataset.row = pos.row;
            piece.dataset.col = pos.col;

            piece.style.backgroundImage = `url(${imageSrc})`;
            piece.style.backgroundPosition = `-${pos.col * 100}px -${pos.row * 100}px`;

            // Losowe rozrzucenie na stole
            piece.style.left = `${50 + Math.random() * 800}px`;
            piece.style.top = `${50 + Math.random() * 400}px`;

            piece.addEventListener('dragstart', e => {
                e.dataTransfer.setData('text/plain', JSON.stringify({ row: pos.row, col: pos.col }));
                piece.style.opacity = '0.6';
            });

            piece.addEventListener('dragend', () => {
                piece.style.opacity = '1';
            });

            table.appendChild(piece);
        });

        // Obsługa upuszczania na slotach
        board.querySelectorAll('.slot').forEach(slot => {
            slot.addEventListener('dragover', e => e.preventDefault());
            slot.addEventListener('drop', e => {
                e.preventDefault();
                const data = JSON.parse(e.dataTransfer.getData('text/plain'));
                const piece = document.querySelector(`.puzzle-piece[data-row="${data.row}"][data-col="${data.col}"]`);

                // Wyczyść poprzedni slot jeśli był zajęty
                if (slot.hasChildNodes()) {
                    const oldPiece = slot.firstChild;
                    table.appendChild(oldPiece);
                    oldPiece.style.left = `${50 + Math.random() * 800}px`;
                    oldPiece.style.top = `${50 + Math.random() * 400}px`;
                }

                slot.appendChild(piece);
                piece.style.position = 'static';

                // Sprawdź poprawność
                if (slot.dataset.row == data.row && slot.dataset.col == data.col) {
                    piece.style.borderColor = 'green';
                } else {
                    piece.style.borderColor = '#333';
                }

                checkIfCompleted();
            });
        });
    }

    function checkIfCompleted() {
        const slots = document.querySelectorAll('.slot');
        let completed = true;
        slots.forEach(slot => {
            if (!slot.hasChildNodes()) {
                completed = false;
                return;
            }
            const piece = slot.firstChild;
            if (slot.dataset.row != piece.dataset.row || slot.dataset.col != piece.dataset.col) {
                completed = false;
            }
        });

        if (completed && Notification.permission === 'granted') {
            new Notification('Brawo!', {
                body: 'Puzzle ułożone poprawnie!',
                icon: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png'
            });
        } else if (completed) {
            alert('Puzzle ułożone! (Włącz powiadomienia, aby zobaczyć systemową notyfikację)');
        }
    }
});