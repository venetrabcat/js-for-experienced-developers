class MySelect extends HTMLElement {
    static {
        const componentName = document.currentScript?.dataset.name;
        if (!customElements.get(componentName)) {
            customElements.define(componentName, this);
            console.log(`Ваш компонент "${componentName}" зарегистрирован`);
        }
    }

    constructor(){
        super();
    }

    connectedCallback(){
        this.#createTemplate();
        this.#renderOptions();
    }

    #selectButton;
    #selectPopup;
    #selectPopupSearch;
    #optionsBox;

    #createTemplate() {
        const template = document.createElement("template");
        template.innerHTML = `
            <button class="select-button"></button>
            <div class="select-popup">
                <input placeholder="Search..."/>
                <div class="select-popup-options"></div>
            </div>
        `;

        this.append(template.content.cloneNode(true));

        this.#selectButton = this.querySelector(".select-button");
        this.#selectPopup = this.querySelector(".select-popup");
        this.#selectPopupSearch = this.querySelector(".select-popup-search");
        this.#optionsBox = this.querySelector(".select-popup-options");
    }

    #collectOptions() {
        return [...this.querySelectorAll('option')].map(option => ({
            value: option.value,
            text: option.textContent,
        }));
    }

    #renderOptions() {
        this.#fillOptions(this.#collectOptions());
        this.querySelectorAll('option').forEach(el => el.remove());
    }

    #fillOptions(options) {
        const template = document.createElement('template');
        template.innerHTML = `
            <label class="option">
                <input type="checkbox"/>
                <span class="option-text"></span>
            </label>
        `;

        options.forEach(({ value, text }) => {
            const fragment = template.content.cloneNode(true);
            const label = fragment.querySelector('.option');
            label.dataset.value = value;
            label.querySelector('.option-text').textContent = text;
            this.#optionsBox.append(label);
        });
    }
}
