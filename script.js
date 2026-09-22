// 1. Load items from list in articles in main block

const items = [
    {
        id: 1,
        title: "Набор деталей",
        price: 1,
        type: "сплав белокамня"
    },
    {
        id: 2,
        title: "Набор инструментов",
        price: 5,
        type: "сплава белокамня"
    },
    {
        id: 3,
        title: "Центнер бетона",
        price: 10,
        type: "сплава белокамня"
    },
    {
        id: 4,
        title: "Металоконструкции",
        price: 10,
        type: "сплавов белокамня"
    },
    {
        id: 5,
        title: "Энергетический модуль",
        price: 15,
        type: "сплава белокамня"
    }
]

const catalogue = document.querySelector(".CatalogueGrid");

items.forEach((item) => {
    // 1.1 Article form
    const card = document.createElement("article");
    card.classList.add("ItemCard");

    const left_part = document.createElement("div");
    left_part.classList.add("TextPart");
    card.append(left_part);

    const image_part = document.createElement("div");
    image_part.classList.add("ImagePart");
    image_part.textContent = "Изображение";
    card.append(image_part);

    // 1.2 Article other
    const title = document.createElement("h3");
    title.textContent = item.title;

    const price = document.createElement("p");
    price.classList.add("ItemPrice");
    price.textContent = `Цена: ${item.price} ${item.type}`;

    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("BuyButton");
    button.dataset.id = item.id;
    button.textContent = "Добавить в корзину";

    left_part.append(title);
    left_part.append(price);
    left_part.append(button);
    catalogue.append(card);
});

// /1



// 2. Cart & buttons

const cart_count = document.querySelector("#cart-count");
const add_buttons = document.querySelectorAll(".BuyButton");
let count = 0;

function addToCart(event) {
    const selected_item_id = items.find((item) => { return item.id == event.target.dataset.id; });
    count = count + selected_item_id.price;
    cart_count.textContent = count;
    event.target.textContent = "Добавлено";
}

add_buttons.forEach((button) => { button.addEventListener("click", addToCart); });

// /2



// 3. Cart window

const open_button = document.querySelector('#open-window');
const close_button = document.querySelector('#close-window');
const window_element = document.querySelector('#cart');

open_button.addEventListener('click', () => {
    window_element.showModal();
});

close_button.addEventListener('click', () => {
    window_element.close();
});

// /3