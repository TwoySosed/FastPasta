import { tags, categories } from "../modules/utils.js";
import { getNotes, addNote, deleteNote, editNote, updateNoteTags, updateNoteCategory } from "../modules/notes.js";

const MAX_NOTE_TAGS = 3;
import { confirmDialog } from "../modules/dialogs.js";
import codeSyntaxHighlight from "@toast-ui/editor-plugin-code-syntax-highlight/dist/toastui-editor-plugin-code-syntax-highlight-all.js";
import colorSyntax from "@toast-ui/editor-plugin-color-syntax";
import Prism from "prismjs";
import "prismjs/components/prism-python.js";
import Editor from "@toast-ui/editor";

function getTagById(tagId) {
    return tags.find(function (tag) {
        return tag.id === tagId;
    });
}

function renderNoteTags(note) {
    const tagsContainer = document.createElement("div");
    tagsContainer.classList.add("note-tags");

    (note.tags || []).forEach(function (tagId) {
        const tag = getTagById(tagId);

        if (!tag) return;

        const tagElement = document.createElement("span");
        tagElement.classList.add("note-tag");
        tagElement.style.backgroundColor = tag.color;
        tagElement.title = tag.name;

        tagsContainer.appendChild(tagElement);
    });

    return tagsContainer;
}

// Переключатель всплывающего меню: открытие/закрытие
function setupPopupToggle(host, popup) {
    let closeListener = null;

    function close() {
        popup.remove();
        if (closeListener) {
            document.removeEventListener("click", closeListener, true);
            closeListener = null;
        }
    }

    function open() {
        close();
        host.appendChild(popup);

        closeListener = function (event) {
            if (!host.contains(event.target)) {
                close();
            }
        };

        // закрытие срабатывает до stopPropagation в обработчиках кнопок
        // (иначе чужие открытые меню не закроются); таймаут — чтобы клик по кнопке
        // открытия не закрыл меню сразу
        setTimeout(function () {
            document.addEventListener("click", closeListener, true);
        }, 0);
    }

    return function toggle() {
        if (closeListener) {
            close();
        } else {
            open();
        }
    };
}

// Выбор тегов: цветные точки выбранных тегов + кнопка с меню цветов.
// onChange вызывается с новым массивом id тегов.
function createTagPicker(initialTags, onChange) {
    let selectedTags = [...initialTags];

    const wrapper = document.createElement("div");
    wrapper.classList.add("note-tags-control");

    const dots = document.createElement("div");
    dots.classList.add("note-tags-dots");

    const addTagButton = document.createElement("button");
    addTagButton.classList.add("note-add-tag");
    addTagButton.textContent = "+";
    addTagButton.title = "Теги";

    const popup = document.createElement("div");
    popup.classList.add("note-popup", "note-popup-tags");

    const menuButtons = tags.map(function (tag) {
        const tagButton = document.createElement("button");
        tagButton.classList.add("note-popup-tag");
        tagButton.style.setProperty("--tag-color", tag.color);
        tagButton.dataset.tagId = tag.id;
        tagButton.addEventListener("click", function (event) {
            event.stopPropagation();

            const isSelected = selectedTags.includes(tag.id);

            if (!isSelected && selectedTags.length >= MAX_NOTE_TAGS) return;

            selectedTags = isSelected
                ? selectedTags.filter(function (id) { return id !== tag.id; })
                : [...selectedTags, tag.id];

            render();
            onChange([...selectedTags]);
        });

        popup.appendChild(tagButton);
        return tagButton;
    });

    function render() {
        dots.replaceChildren();

        selectedTags.forEach(function (tagId) {
            const tag = getTagById(tagId);

            if (!tag) return;

            const dot = document.createElement("button");
            dot.classList.add("note-toolbar-tag");
            dot.style.setProperty("--tag-color", tag.color);
            dot.title = tag.name + " — убрать тег";
            dot.addEventListener("click", function (event) {
                event.stopPropagation();

                selectedTags = selectedTags.filter(function (id) {
                    return id !== tagId;
                });
                render();
                onChange([...selectedTags]);
            });

            dots.appendChild(dot);
        });

        menuButtons.forEach(function (button) {
            const tagId = Number(button.dataset.tagId);
            const isSelected = selectedTags.includes(tagId);
            const isDisabled = !isSelected && selectedTags.length >= MAX_NOTE_TAGS;

            button.classList.toggle("is-selected", isSelected);
            button.classList.toggle("is-disabled", isDisabled);
            button.title = isDisabled
                ? "Максимум " + MAX_NOTE_TAGS + " тега на заметку"
                : getTagById(tagId).name;
        });
    }

    const togglePopup = setupPopupToggle(wrapper, popup);
    addTagButton.addEventListener("click", function (event) {
        event.stopPropagation();
        togglePopup();
    });

    render();
    // popup добавляется в DOM только при открытии (setupPopupToggle)
    wrapper.append(dots, addTagButton);

    return wrapper;
}

// Выбор категории: кнопка "Категория" с выпадающим списком.
// onChange вызывается с названием выбранной категории.
function createCategoryPicker(initialCategory, onChange) {
    let selectedCategory = initialCategory || "Без категории";

    const wrapper = document.createElement("div");
    wrapper.classList.add("note-category-control");

    const button = document.createElement("button");
    button.classList.add("note-category-button");
    button.textContent = "Категория";
    button.title = "Выбрать категорию";

    const popup = document.createElement("div");
    popup.classList.add("note-popup", "note-popup-categories");

    const menuItems = categories.map(function (categoryName) {
        const item = document.createElement("button");
        item.classList.add("note-popup-category");
        item.textContent = categoryName;
        item.addEventListener("click", function (event) {
            event.stopPropagation();

            selectedCategory = categoryName;
            render();
            onChange(categoryName);
        });

        popup.appendChild(item);
        return item;
    });

    function render() {
        // если категория не выбрана, показываем нейтральную надпись "Категория"
        button.textContent = selectedCategory !== "Без категории"
            ? selectedCategory
            : "Категория";

        menuItems.forEach(function (item) {
            item.classList.toggle("is-selected", item.textContent === selectedCategory);
        });
    }

    const togglePopup = setupPopupToggle(wrapper, popup);
    button.addEventListener("click", function (event) {
        event.stopPropagation();
        togglePopup();
    });

    render();
    // popup добавляется в DOM только при открытии (setupPopupToggle)
    wrapper.append(button);

    return wrapper;
}

function renderNoteCard(note) {
    const noteCard = document.createElement("div");
    noteCard.classList.add("note-card");

    const title = document.createElement("h3");
    title.textContent = note.title;

    const content = document.createElement("div");
    content.classList.add("note-content");
    content.innerHTML = DOMPurify.sanitize(marked.parse(note.content || ""));

    //const devInfo = document.createElement("p");    // ОТЛАДКА !!!!!!!!!!!
    //devInfo.textContent = note.id;

    // Нижняя панель: теги и категория
    const footer = document.createElement("div");
    footer.classList.add("note-footer");

    const noteTags = renderNoteTags(note);

    const category = document.createElement("span");
    category.classList.add("note-category");
    category.textContent = note.type;

    footer.append(noteTags, category);

    // Всплывающее меню
    const toolbar = document.createElement("div");
    toolbar.classList.add("note-toolbar");

    const editButton = document.createElement("button");
    editButton.classList.add("note-action");
    editButton.textContent = "✎";
    editButton.title = "Редактировать";
    editButton.addEventListener("click", async function (event) {
        event.stopPropagation();

        renderEditNoteForm(note); // передаем объект заметки в функцию renderNoteForm
        renderNotes(getNotes());
    });

    const deleteButton = document.createElement("button");
    deleteButton.classList.add("note-action");
    deleteButton.textContent = "×";
    deleteButton.title = "Удалить";
    deleteButton.addEventListener("click", async function (event) {
    event.stopPropagation();

    const confirmed = await confirmDialog(
        "Вы действительно хотите удалить заметку?",
        "Удаление заметки"
    );

    if (!confirmed) return;

    deleteNote(note.id);
    renderNotes(getNotes());
});

    // Левая часть панели
    const tagsControl = createTagPicker(note.tags || [], function (newTags) {
        updateNoteTags(note.id, newTags);
        renderNotes(getNotes());
    });
    tagsControl.classList.add("note-toolbar-left");

    // Кнопка выбора категории (у правого края)
    const categoryControl = createCategoryPicker(note.type, function (newCategory) {
        updateNoteCategory(note.id, newCategory);
        renderNotes(getNotes());
    });

    toolbar.append(tagsControl, editButton, deleteButton, categoryControl);

    noteCard.append(title, content, /*devInfo,*/ footer, toolbar);

    return noteCard;
}

function renderNotes(notes) {
    const notesContainer = document.getElementById("pageContent");

    // Очищаем контейнер
    notesContainer.replaceChildren();

    const notesGrid = document.createElement("div");
    notesGrid.classList.add("notes-grid");

    const addNoteButton = document.createElement("div");
    addNoteButton.classList.add("note-card", "add-note-button");
    addNoteButton.textContent = "+"; // карточка добавления заметки

    addNoteButton.addEventListener("click", function () {
        renderNoteForm();
    });

    notesGrid.appendChild(addNoteButton);

    notes.forEach(function (note) {
        const noteCard = renderNoteCard(note);
        notesGrid.appendChild(noteCard);
    });

    notesContainer.appendChild(notesGrid);
}

function createEditorInstance(container, initialContent = "") {
    return new Editor({
        plugins: [codeSyntaxHighlight, colorSyntax],
        usageStatistics: false,
        el: container,
        height: "100%",
        theme: document.body.classList.contains("light-theme") ? "light" : "dark",
        initialEditType: "markdown",
        previewStyle: "vertical",
        placeholder: "Содержание заметки",
        initialValue: initialContent
    });
}

function renderNoteForm() {
    const modal = document.createElement("div");
    modal.classList.add("note-modal");

    const form = document.createElement("div");
    form.classList.add("note-form");

    const title = document.createElement("h2");
    title.textContent = "Новая заметка";

    const titleInput = document.createElement("input");
    titleInput.classList.add("note-input");
    titleInput.type = "text";
    titleInput.placeholder = "Название заметки";
    titleInput.required = true;

    const editorContainer = document.createElement("div");
    editorContainer.classList.add("note-editor-container");

    // Выбор тегов и категории (внизу формы, слева)
    let selectedTags = [];
    let selectedCategory = "Без категории";

    const formToolbar = document.createElement("div");
    formToolbar.classList.add("note-form-toolbar");

    const tagsControl = createTagPicker(selectedTags, function (newTags) {
        selectedTags = newTags;
    });

    const categoryControl = createCategoryPicker(selectedCategory, function (newCategory) {
        selectedCategory = newCategory;
    });

    formToolbar.append(tagsControl, categoryControl);

    const buttons = document.createElement("div");
    buttons.classList.add("note-form-buttons");

    const cancelButton = document.createElement("button");
    cancelButton.classList.add("note-cancel-button");
    cancelButton.textContent = "Отмена";

    const createButton = document.createElement("button");
    createButton.classList.add("note-create-button");
    createButton.textContent = "Создать";

    buttons.append(cancelButton, createButton);
    form.append(title, titleInput, editorContainer, formToolbar, buttons);
    modal.appendChild(form);

    document.body.appendChild(modal);

    const editor = createEditorInstance(editorContainer);
    const closeModal = () => {
        editor.destroy();
        modal.remove();
    };

    cancelButton.addEventListener("click", closeModal);
    createButton.addEventListener("click", function () {
        const noteTitle = titleInput.value.trim();

        if (!noteTitle) {
            titleInput.focus();
            return;
        }

        addNote(noteTitle, editor.getMarkdown(), selectedTags, selectedCategory);
        closeModal();
        renderNotes(getNotes());
    });

    titleInput.focus();
}

function renderEditNoteForm(note) {
    const modal = document.createElement("div");
    modal.classList.add("note-modal");

    const form = document.createElement("div");
    form.classList.add("note-form");

    const title = document.createElement("h2");
    title.textContent = "Редактирование заметки";

    const titleInput = document.createElement("input");
    titleInput.classList.add("note-input");
    titleInput.value = note.title;
    titleInput.type = "text";
    titleInput.placeholder = "Название заметки";
    titleInput.required = true;

    const editorContainer = document.createElement("div");
    editorContainer.classList.add("note-editor-container");

    // Выбор тегов и категории (внизу формы, слева)
    let selectedTags = [...(note.tags || [])];
    let selectedCategory = note.type || "Без категории";

    const formToolbar = document.createElement("div");
    formToolbar.classList.add("note-form-toolbar");

    const tagsControl = createTagPicker(selectedTags, function (newTags) {
        selectedTags = newTags;
    });

    const categoryControl = createCategoryPicker(selectedCategory, function (newCategory) {
        selectedCategory = newCategory;
    });

    formToolbar.append(tagsControl, categoryControl);

    const buttons = document.createElement("div");
    buttons.classList.add("note-form-buttons");

    const cancelButton = document.createElement("button");
    cancelButton.classList.add("note-cancel-button");
    cancelButton.textContent = "Отмена";

    const editButton = document.createElement("button");
    editButton.classList.add("note-create-button");
    editButton.textContent = "Сохранить";

    buttons.append(cancelButton, editButton);
    form.append(title, titleInput, editorContainer, formToolbar, buttons);
    modal.appendChild(form);

    document.body.appendChild(modal);

    const editor = createEditorInstance(editorContainer, note.content || "");
    const closeModal = () => {
        editor.destroy();
        modal.remove();
    };

    cancelButton.addEventListener("click", closeModal);
    editButton.addEventListener("click", function () {
        const noteTitle = titleInput.value.trim();

        if (!noteTitle) {
            titleInput.focus();
            return;
        }

        editNote(note.id, noteTitle, editor.getMarkdown(), selectedTags, selectedCategory);
        closeModal();
        renderNotes(getNotes());
    });

    titleInput.focus();
}

 export function initHome() {
    const notes = getNotes();
    renderNotes(notes)
}