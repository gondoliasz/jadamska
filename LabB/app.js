(() => {
    const STORAGE_KEY = 'labB_tasks_v1';
    const taskListEl = document.getElementById('taskList');
    const searchEl = document.getElementById('search');
    const newTextEl = document.getElementById('newTaskText');
    const newDueEl = document.getElementById('newTaskDue');
    const addBtn = document.getElementById('addBtn');
    const msgEl = document.getElementById('msg');
    const emptyHint = document.getElementById('emptyHint');

    let tasks = loadTasks();

    // ---- Wystawienie tasks do debugowania w konsoli ----
    window.tasks = tasks;

    // ---- Funkcja do logowania stanu ----
    window.logTasks = () => {
        console.log('--- tasks ---');
        console.log(tasks);
        console.log('--- LocalStorage ---');
        console.log(localStorage.getItem(STORAGE_KEY));
    };

    function loadTasks() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return arr.map(t => ({ id: t.id, text: t.text, due: t.due || '', done: !!t.done }));
        } catch (e) {
            return [];
        }
    }

    function saveTasks() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        window.tasks = tasks; // aktualizacja widoczna w konsoli
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, s => ({
            '&':'&amp;',
            '<':'&lt;',
            '>':'&gt;',
            '"':'&quot;',
            "'":"&#39;"
        }[s]));
    }

    function formatDue(iso) {
        if (!iso) return '';
        const [datePart] = iso.split('T');
        return datePart || '';
    }

    function highlight(text, term) {
        if (!term || term.length < 2) return escapeHtml(text);
        const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(esc, 'gi');
        return escapeHtml(text).replace(re, match => '<mark>' + escapeHtml(match) + '</mark>');
    }

    function render() {
        const q = searchEl.value.trim();
        const filterActive = q.length >= 2;
        const filtered = filterActive
            ? tasks.filter(t => t.text.toLowerCase().includes(q.toLowerCase()))
            : tasks.slice();

        taskListEl.innerHTML = '';
        emptyHint.style.display = filtered.length === 0 ? 'block' : 'none';

        filtered.forEach(task => {
            const li = document.createElement('li');
            li.dataset.id = task.id;

            const left = document.createElement('div');
            left.className = 'left';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = !!task.done;
            cb.addEventListener('change', () => {
                task.done = cb.checked;
                saveTasks();
                render();
            });
            left.appendChild(cb);

            const textDiv = document.createElement('div');
            textDiv.className = 'text';
            textDiv.innerHTML = highlight(task.text, filterActive ? q : '');
            if (task.done) textDiv.style.textDecoration = 'line-through';
            textDiv.title = 'Kliknij, aby edytować';
            left.appendChild(textDiv);

            const dueDiv = document.createElement('div');
            dueDiv.className = 'due';
            dueDiv.textContent = task.due ? formatDue(task.due) : '';
            left.appendChild(dueDiv);

            const delBtn = document.createElement('button');
            delBtn.className = 'delete';
            delBtn.type = 'button';
            delBtn.textContent = '🗑';
            delBtn.title = 'Usuń';
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                removeTask(task.id);
            });

            // klik w tekst lub datę → wejście w tryb edycji
            textDiv.addEventListener('click', (e) => {
                e.stopPropagation();
                enterEditMode(li, task, 'text');
            });
            dueDiv.addEventListener('click', (e) => {
                e.stopPropagation();
                enterEditMode(li, task, 'due');
            });

            li.appendChild(left);
            li.appendChild(delBtn);
            taskListEl.appendChild(li);
        });
    }

    function addTask(text, due) {
        const trimmed = text.trim();
        const validation = validateTextAndDue(trimmed, due);
        if (!validation.ok) {
            showMsg(validation.msg);
            return false;
        }
        const t = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2,8),
            text: trimmed,
            due: due || '',
            done: false
        };
        tasks.unshift(t);
        saveTasks();
        render();
        clearMsg();
        return true;
    }

    function removeTask(id) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        render();
    }

    function validateTextAndDue(text, due) {
        if (text.length < 3) return { ok:false, msg:'Treść musi mieć co najmniej 3 znaki.' };
        if (text.length > 255) return { ok:false, msg:'Treść nie może przekraczać 255 znaków.' };
        if (due) {
            const today = new Date();
            const dueDate = new Date(due);
            today.setHours(0,0,0,0);
            dueDate.setHours(0,0,0,0);
            if (dueDate < today) return { ok:false, msg:'Data musi być dzisiaj lub w przyszłości.' };
        }
        return { ok:true };
    }

    function showMsg(s) { msgEl.textContent = s; }
    function clearMsg() { msgEl.textContent = ''; }

    // ---- Tryb edycji z osobnym kontenerem inputów pod spodem ----
    function enterEditMode(li, task, focusField) {
        if (li.querySelector('.edit-container')) return;

        const editContainer = document.createElement('div');
        editContainer.className = 'edit-container';
        editContainer.style.display = 'flex';
        editContainer.style.gap = '8px';
        editContainer.style.marginTop = '4px';

        const textInput = document.createElement('input');
        textInput.type = 'text';
        textInput.value = task.text;
        textInput.style.flex = '1';

        const dateInput = document.createElement('input');
        dateInput.type = 'date';
        dateInput.value = task.due ? formatDue(task.due) : '';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.textContent = 'Zapisz';

        saveBtn.addEventListener('click', () => {
            const v = validateTextAndDue(textInput.value.trim(), dateInput.value);
            if (!v.ok) {
                showMsg(v.msg);
                return;
            }
            task.text = textInput.value.trim();
            task.due = dateInput.value;
            saveTasks();
            render();
        });

        [textInput, dateInput].forEach(input => {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') render();
                if (e.key === 'Enter') { e.preventDefault(); saveBtn.click(); }
            });
        });

        editContainer.appendChild(textInput);
        editContainer.appendChild(dateInput);
        editContainer.appendChild(saveBtn);
        li.appendChild(editContainer);

        if (focusField === 'text') textInput.focus();
        else if (focusField === 'due') dateInput.focus();
    }

    addBtn.addEventListener('click', () => {
        const ok = addTask(newTextEl.value, newDueEl.value);
        if (ok) {
            newTextEl.value = '';
            newDueEl.value = '';
            newTextEl.focus();
            logTasks(); // automatyczne logowanie po dodaniu zadania
        }
    });

    newTextEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addBtn.click();
    });

    searchEl.addEventListener('input', () => render());

    render();
})();
