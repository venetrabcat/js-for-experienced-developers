class MySelect extends HTMLElement {
    static {
        const componentName = document.currentScript?.dataset.name;
        if (!customElements.get(componentName)) {
            customElements.define(componentName, this);
            console.log(`Ваш компонент "${componentName}" зарегистрирован`);
        }
    }

    #selectButton;
    #selectPopup;
    #selectPopupSearch;
    #optionsBox;
    #shadow;
    #boundTogglePopup;
    #boundCloseOnOutsideClick;
    #optionsData = [];
    #selectedValues = new Set();
    #boundOnOptionChange;
    #boundOnSearchInput;

    constructor(){
        super();
    }

    connectedCallback(){
        this.#shadow = this.attachShadow({ mode: "open" });
        this.#createTemplate();
        this.#renderOptions();
        this.#bindOutsideClick();
        this.#updateButtonText();
    }

    disconnectedCallback() {
        this.#selectButton.removeEventListener("click", this.#boundTogglePopup);
        this.#optionsBox.removeEventListener("change", this.#boundOnOptionChange);
        this.#selectPopupSearch.removeEventListener("input", this.#boundOnSearchInput);
        document.removeEventListener("click", this.#boundCloseOnOutsideClick);
    }

    get value() {
        return [...this.#selectedValues].join(",");
    }

    set value(newValue) {
        const values = (newValue ?? "")
            .split(",")
            .map(value => value.trim())
            .filter(Boolean);

        this.#selectedValues = new Set(values);
        this.#syncCheckboxes();
        this.#updateButtonText();
    }

    #createTemplate() {
        const template = document.createElement("template");
        template.innerHTML = `
            <style>
                :host {
                  position: relative;
                  display: inline-block;
                  min-width: 20rem;
                  font-family: var(--select-font-family, Segoe UI), sans-serif;
                }
        
                .select-button {
                  position: relative;
                  width: 100%;
                  min-height: 2.75rem;
                  padding: 0.75rem 2.75rem 0.75rem 0.9375rem;
                  border: 1px solid var(--select-border-color, #cbd5e1);
                  border-radius: 0.6rem;
                  background: var(--select-button-background, #ffffff);
                  text-align: left;
                  font: inherit;
                  cursor: pointer;
                }
        
                .select-button::after {
                  content: "";
                  position: absolute;
                  top: 50%;
                  right: 1rem;
                  width: 0.6rem;
                  height: 0.6rem;
                  border-right: 2px solid var(--select-icon-color, #64748b);
                  border-bottom: 2px solid var(--select-icon-color, #64748b);
                  transform: translateY(-65%) rotate(45deg);
                  transition: transform 0.2s ease;
                }
        
                .select-button:hover {
                  border-color: var(--select-border-color-hover, #94a3b8);
                  box-shadow: 0 1px 2px rgb(15 23 42 / 0.08), 0 14px 36px rgb(15 23 42 / 0.1);
                }
        
                .select-popup {
                  display: none;
                  position: absolute;
                  z-index: 1000;
                  top: calc(100% + 0.5rem);
                  left: 0;
                  padding: 0.75rem;
                  background: var(--select-popup-background, #fff);
                  border: 1px solid var(--select-border-color, #cbd5e1);
                  border-radius: 0.6rem;
                  box-shadow: 0 20px 50px rgb(15 23 42 / 0.16), 0 8px 24px rgb(15 23 42 / 0.08);
                  width: 100%;
                  box-sizing: border-box;
                }
        
                .select-popup.open {
                  display: block;
                }
        
                .select-popup-search {
                  width: 100%;
                  margin-bottom: 0.5rem;
                  padding: 0.7rem 0.875rem;
                  border: 1px solid var(--select-search-border-color, #dbe2ea);
                  border-radius: 0.6rem;
                  background: var(--select-search-background, #f8fafc);
                  font: inherit;
                  box-sizing: border-box;
                }
        
                .select-popup-options {
                  display: grid;
                  overflow-y: auto;
                }
        
                .option {
                  display: grid;
                  grid-template-columns: 1rem 1fr;
                  gap: 0.75rem;
                  align-items: center;
                  padding: 0.75rem 0.875rem;
                  border-radius: 0.6rem;
                  cursor: pointer;
                }
        
                .option:hover {
                  background: var(--select-option-hover-background, #f1f5f9);
                }
        
                .option input {
                  width: 1rem;
                  height: 1rem;
                }
            </style>

            <button class="select-button"></button>
            <div class="select-popup">
                <slot name="search">
                    <input placeholder="Search..." class="select-popup-search" />
                </slot>
                <div class="select-popup-options"></div>
            </div>
        `;

        this.#shadow.append(template.content.cloneNode(true));

        this.#selectButton = this.#shadow.querySelector(".select-button");
        this.#selectPopup = this.#shadow.querySelector(".select-popup");
        this.#selectPopupSearch = this.#shadow.querySelector(".select-popup-search");
        this.#optionsBox = this.#shadow.querySelector(".select-popup-options");

        this.#selectButton.addEventListener("click", this.#boundTogglePopup = (e) => {
            e.stopPropagation();
            this.#togglePopup();
        });

        this.#optionsBox.addEventListener("change", this.#boundOnOptionChange = (e) => {
            const checkbox = e.target;
            if (checkbox.tagName !== "INPUT") {
                return;
            }

            const label = checkbox.closest(".option");
            const { value } = label.dataset;

            if (checkbox.checked) {
                this.#selectedValues.add(value);
            } else {
                this.#selectedValues.delete(value);
            }

            this.#updateButtonText();
            this.dispatchEvent(new Event("change", { bubbles: true }));
        });

        this.#selectPopupSearch.addEventListener("input", this.#boundOnSearchInput = (e) => {
            this.#filterOptions(e.target.value);
        });
    }

    #togglePopup() {
        this.#selectPopup.classList.toggle("open");

        if (this.#selectPopup.classList.contains("open")) {
            this.#selectPopupSearch.focus();
        }
    }

    #bindOutsideClick() {
        this.#boundCloseOnOutsideClick = (e) => {
            if (!this.contains(e.target)) {
                this.#selectPopup.classList.remove("open");
            }
        };
        document.addEventListener("click", this.#boundCloseOnOutsideClick);
    }

    #collectOptions() {
        return [...this.querySelectorAll("option")].map(option => ({
            value: option.value,
            text: option.textContent,
            selected: option.hasAttribute("selected"),
        }));
    }

    #renderOptions() {
        this.#optionsData = this.#collectOptions();
        this.#optionsData
            .filter(({ selected }) => selected)
            .forEach(({ value }) => this.#selectedValues.add(value));

        this.#fillOptions(this.#optionsData);
        this.querySelectorAll("option").forEach(el => el.remove());
    }

    #fillOptions(options) {
        const template = document.createElement("template");
        template.innerHTML = `
            <label class="option">
                <input type="checkbox" />
                <span class="option-text"></span>
            </label>
        `;

        options.forEach(({ value, text }) => {
            const fragment = template.content.cloneNode(true);
            const label = fragment.querySelector(".option");
            const checkbox = fragment.querySelector("input");
            label.dataset.value = value;
            label.querySelector(".option-text").textContent = text;
            checkbox.checked = this.#selectedValues.has(value);
            this.#optionsBox.append(label);
        });
    }

    #syncCheckboxes() {
        this.#optionsBox.querySelectorAll(".option").forEach(label => {
            const checkbox = label.querySelector("input");
            checkbox.checked = this.#selectedValues.has(label.dataset.value);
        });
    }

    #updateButtonText() {
        const selectedTexts = this.#optionsData
            .filter(({ value }) => this.#selectedValues.has(value))
            .map(({ text }) => text);

        this.#selectButton.textContent = selectedTexts.length
            ? selectedTexts.join(", ")
            : "Выберите...";
    }

    #filterOptions(query) {
        const normalizedQuery = query.trim().toLowerCase();

        this.#optionsBox.querySelectorAll(".option").forEach(label => {
            const text = label.querySelector(".option-text").textContent.toLowerCase();
            label.style.display = text.includes(normalizedQuery) ? "" : "none";
        });
    }
}
