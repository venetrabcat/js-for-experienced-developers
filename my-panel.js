class MyPanel extends HTMLElement {
    static observedAttributes = ['header', 'sub-header'];

    get #headerText() {
        return this.getAttribute('header') || 'Default header';
    }

    get #subHeaderText() {
        return this.getAttribute('sub-header') || '';
    }

    static {
        const componentName = document.currentScript?.dataset.name;
        if (!customElements.get(componentName)) {
            customElements.define(componentName, this);
            console.log(`Ваш компонент "${componentName}" зарегистрирован`);
        }
    }

    #shadow;
    #header;
    #toggleIcon;
    #contentWrapper;
    #contentInner;
    #resizeObserver;
    #animating = false;
    #collapsed = false;
    #toggleable = true;
    #boundOnHeaderClick;

    constructor() {
        super();
        this.#shadow = this.attachShadow({mode: "open"});
        this.#render();
        this.#bindEvents();
        this.#initResizeObserver();
        this.#updateVisibility(false);
        this.#updateIcon();
    }

    get collapsed() {
        return this.#collapsed;
    }

    set collapsed(val) {
        const newVal = Boolean(val);
        if (this.#collapsed === newVal) return;
        this.#collapsed = newVal;
        this.#updateVisibility(true);
        this.#updateIcon();
        this.dispatchEvent(new CustomEvent("toggle", {
            bubbles: true,
            detail: {collapsed: this.#collapsed}
        }));
    }


    toggle() {
        this.collapsed = !this.collapsed;
    }

    disconnectedCallback() {
        if (this.#resizeObserver) this.#resizeObserver.disconnect();
        if (this.#header && this.#boundOnHeaderClick) {
            this.#header.removeEventListener("click", this.#boundOnHeaderClick);
        }
    }

    #render() {
        this.#shadow.innerHTML = "";
        const template = document.createElement("template");
        template.innerHTML =
            `
                <style>
                    :host { display: block; font-family: system-ui, sans-serif; margin-bottom: 0.5rem; }
                    .panel { border: 1px solid #d1d5db; border-radius: 0.5rem; background: white; }
                    .header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 0.75rem 1rem;
                    background: #f9fafb;
                    font-weight: 500;
                    border-bottom: 1px solid #e5e7eb;
                    cursor: default;
                    }
                    :host([toggleable]) .header,
                    .toggleable .header {
                    cursor: pointer;
                    }
                    .panel-sub-header-text {
                    display: block;
                    margin-top: 0.375rem;
                    color: #64748b;
                    font-size: 0.875rem;
                    font-weight: 400;
                    }
                    .title { flex: 1; }
                    .toggle-icon {
                    user-select: none;
                    margin-left: 0.5rem;
                    transition: transform 0.2s;
                    display: inline-block;
                    }
                    .content {
                    transition: height 0.25s ease-out;
                    }
                    .content-inner {
                    padding: 1rem;
                    }
                    ::slotted([slot="footer"]) {
                    display: block;
                    padding: 0.75rem 1rem;
                    background: #fefce8;
                    border-top: 1px solid #e5e7eb;
                    font-size: 0.875rem;
                    }
                </style>
                <div class="panel">
                    <div class="header">
                        <div class="title">
                            <div class="title">
                                <span class="panel-header-text">${this.#headerText}</span>
                                <span class="panel-sub-header-text" ${this.#subHeaderText ? '' : 'hidden'}>${this.#subHeaderText}</span>
                            </div>
                        </div>
                        <span class="toggle-icon">▼</span>
                    </div>
                    <div class="content">
                        <div class="content-inner">
                            <slot name="body"></slot>
                        </div>
                        <slot name="footer"></slot>
                    </div>
                </div>
        `;
        this.#shadow.innerHTML = "";
        this.#shadow.append(template.content.cloneNode(true));

        this.#header = this.#shadow.querySelector(".header");
        this.#toggleIcon = this.#shadow.querySelector(".toggle-icon");
        this.#contentWrapper = this.#shadow.querySelector(".content");
        this.#contentInner = this.#shadow.querySelector(".content-inner");
    }

    #bindEvents() {
        this.#boundOnHeaderClick = () => {
            if (this.#toggleable) {
                this.toggle()
            }
        };
        this.#header.addEventListener("click", this.#boundOnHeaderClick);
    }

    #initResizeObserver() {
        this.#resizeObserver = new ResizeObserver(() => {
            if (!this.#animating && !this.#collapsed) {
                this.#contentWrapper.style.height = this.#contentWrapper.scrollHeight + "px";
            }
        });
        this.#resizeObserver.observe(this.#contentInner);
    }

    #updateVisibility(animate) {
        if (!this.#contentWrapper) {
            return
        }

        if (this.#animating) {
            this.#contentWrapper.style.transition = "none";
            this.#contentWrapper.offsetHeight;
            this.#contentWrapper.style.transition = "";
        }

        if (this.#collapsed) {
            this.#contentWrapper.style.overflow = "hidden";
            const currentHeight = this.#contentWrapper.scrollHeight;
            this.#contentWrapper.style.height = currentHeight + "px";
            this.#contentWrapper.offsetHeight;
            this.#contentWrapper.style.height = "0px";
        } else {
            this.#contentWrapper.style.height = "auto";
            const fullHeight = this.#contentWrapper.scrollHeight;
            this.#contentWrapper.style.height = "0px";
            this.#contentWrapper.offsetHeight;
            this.#contentWrapper.style.height = fullHeight + "px";
        }

        if (animate) {
            this.#animating = true;
            const onEnd = () => {
                this.#animating = false;
                if (!this.#collapsed) {
                    this.#contentWrapper.style.overflow = "";
                }
                this.#contentWrapper.removeEventListener("transitionend", onEnd);
            };
            this.#contentWrapper.addEventListener("transitionend", onEnd, {once: true});
        } else {
            this.#contentWrapper.style.height = this.#collapsed ? "0px" : "auto";
            if (!this.#collapsed) {
                this.#contentWrapper.style.overflow = "";
            }
        }
    }

    #updateIcon() {
        if (this.#toggleIcon) {
            this.#toggleIcon.textContent = this.#collapsed ? "▶" : "▼";
        }
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (oldValue === newValue || !this.#shadow) {
            return;
        }

        if (name === 'header') {
            const header = this.#shadow.querySelector('.panel-header-text');

            if (header) {
                header.textContent = this.#headerText;
            }
        }

        if (name === 'sub-header') {
            const subHeader = this.#shadow.querySelector('.panel-sub-header-text');

            if (subHeader) {
                subHeader.textContent = this.#subHeaderText;
                subHeader.hidden = !this.#subHeaderText;
            }
        }
    }
}
