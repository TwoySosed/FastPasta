export function initNotes() {
    const pageContent = document.getElementById("pageContent");

    const title = document.createElement("h1");
    title.classList.add("theme-title");
    title.textContent = "Заметки";

    pageContent.appendChild(title);
}