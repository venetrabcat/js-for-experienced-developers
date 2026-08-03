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
}
