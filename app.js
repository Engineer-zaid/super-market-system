 const PRODUCTS_KEY = "supermarketProducts";
const SALES_KEY = "supermarketSales";
const INVOICES_KEY = "supermarketInvoices";

const CATEGORIES = [
  "الخضروات والفاكهة",
  "الألبان والجبن",
  "البقالة والحبوب",
  "الزيوت والصلصات",
  "المشروبات",
  "السناكس والحلويات",
  "المجمدات",
  "المنظفات"
];

let products = [];
let cart = [];
let language = "ar";
let selectedCategory = "";

const $ = id => document.getElementById(id);

// حماية النصوص
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// تصنيف المنتجات تلقائياً
function detectCategory(product) {
  const name = String(
    (product.name_ar || "") + " " + (product.name_en || "")
  ).toLowerCase();

  if (/لبن|حليب|جبن|جبنة|زبادي|قشطة|زبدة|كريمة/.test(name))
    return "الألبان والجبن";

  if (/فراخ|دجاج|لحوم|لحم|برجر|ناجتس|سمك|اسماك|جمبري|رنجة|سردين|تونة|فسيخ|ملوحة|بطاطس مجمدة/.test(name))
    return "المجمدات";

  if (/خضار|فاكه|طماطم|خيار|بطاطس|بصل|جزر|تفاح|موز|برتقال|مانجو|عنب|ليمون/.test(name))
    return "الخضروات والفاكهة";

  if (/بيبسي|ميراندا|ريدبول|مشروب|عصير|مياه|كوكاكولا|كوكا|سبرايت|سفن|شويبس|فانتا|راني|مونستر|ايس تي|شاي مثلج/.test(name))
    return "المشروبات";

  if (/شيبسي|شبسي|شبسه|دوريتوس|تايجر|كرانشي|برينجلز|بسكويت|اوريو|أوريو|اولكر|ويفر|كيت كات|كادبوري|جالاكسي|سنيكرز|هوهوز|تودو|مولتو|كرواسون|لبان|مصاصات|بمبوني|جيلي|مارشميلو|حلاوه|حلاوة|فشار|مكسرات|سوداني|لب ابيض|لب سوري|لب سوبر|حمص محمص|مقرمشات/.test(name))
    return "السناكس والحلويات";

  if (/زيت|سمن|صلص|معجون|خل|كاتشب|مايونيز|موسترد|مستردة|باربكيو|صويا|طحينه|طحينة/.test(name))
    return "الزيوت والصلصات";

  if (/منظف|مسحوق|صابون|شامبو|مطهر|كلور|سائل غسيل|مناديل|ملمع|معطر|داوني|بريل|برسيل|فيري/.test(name))
    return "المنظفات";

  return "البقالة والحبوب";
}

// توحيد الأقسام القديمة
function normalizeCategory(category, product) {
  const value = String(category || "").trim();

  const aliases = {
    "الخضروات": "الخضروات والفاكهة",
    "الفواكه": "الخضروات والفاكهة",
    "الفاكهة": "الخضروات والفاكهة",
    "الألبان": "الألبان والجبن",
    "منتجات الألبان": "الألبان والجبن",
    "الحبوب": "البقالة والحبوب",
    "البقالة": "البقالة والحبوب",
    "الصلصات": "الزيوت والصلصات",
    "الزيوت": "الزيوت والصلصات",
    "الحلويات": "السناكس والحلويات",
    "السناكس": "السناكس والحلويات",
    "المجمدات واللحوم": "المجمدات",
    "المنظفات المنزلية": "المنظفات"
  };

  if (CATEGORIES.includes(value)) return value;

  if (aliases[value]) return aliases[value];

  return detectCategory(product);
}

// صور المنتجات
function getProductImage(product) {
  if (product.image) return product.image;

  const name = String(
    (product.name_ar || "") + " " + (product.name_en || "")
  ).toLowerCase();

  const images = [
    [/لبن|حليب/, "milk.jpg"],
    [/سكر/, "sugar.jpg"],
    [/أرز|ارز|rice/, "rice.jpg"],
    [/زيت|oil/, "oil.jpg"],
    [/مكرونة|pasta/, "pasta.jpg"],
    [/جبنة|جبنه|cheese/, "cheese.jpg"],
    [/لانشون|luncheon/, "luncheon.jpg"],
    [/دقيق|flour/, "Accurate.jpg"],
    [/لسان عصفور/, "A bird's tongue.jpg"],
    [/صلصه|صلصة|sauce/, "sauce.jpg"],
    [/فراخ|دجاج|chicken/, "chickens.jpg"],
    [/لحوم|لحم|meat/, "meat.jpg"],
    [/تونه|تونة|tuna/, "tuna.jpg"],
    [/تويست|twist/, "twst.jpg"]
  ];

  for (const [pattern, file] of images) {
    if (pattern.test(name)) {
      return "images/" + file;
    }
  }

  return "images/default.jpg";
}

// تحميل المنتجات
async function loadProducts() {
  try {
    const saved = localStorage.getItem(PRODUCTS_KEY);

    if (saved) {
      products = JSON.parse(saved);
    } else {
      const response = await fetch("./database/products.json");

      if (!response.ok) {
        throw new Error("Products file not found");
      }

      products = await response.json();
    }

    if (!Array.isArray(products)) {
      throw new Error("Invalid products data");
    }

    let changed = false;

    products.forEach(product => {
      const category = normalizeCategory(
        product.category || product.category_ar,
        product
      );

      if (product.category !== category) {
        product.category = category;
        changed = true;
      }
    });

    if (!saved || changed) {
      saveProducts();
    }

    displayProducts();

  } catch (error) {
    console.error("Products error:", error);

    if ($("productsContainer")) {
      $("productsContainer").innerHTML =
        "<p>تعذر تحميل المنتجات. تأكد من ملف products.json</p>";
    }
  }
}

// حفظ المنتجات
function saveProducts() {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  } catch (error) {
    console.error("Save products error:", error);
    alert("تعذر حفظ المنتجات في المتصفح");
  }
}

// قراءة البيانات المحفوظة
function getSavedList(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// فلترة المنتجات
function getFilteredProducts() {
  const searchValue = $("search")
    ? $("search").value.trim().toLowerCase()
    : "";

  return products.filter(product => {
    const nameAr = String(product.name_ar || "").toLowerCase();
    const nameEn = String(product.name_en || "").toLowerCase();

    const matchesSearch =
      nameAr.includes(searchValue) ||
      nameEn.includes(searchValue);

    const matchesCategory =
      !selectedCategory ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });
}

// عرض المنتجات
function displayProducts(list = getFilteredProducts()) {
  const container = $("productsContainer");

  if (!container) return;

  if (!list.length) {
    container.innerHTML = "<p>لا توجد منتجات في هذا القسم حالياً</p>";
    return;
  }

  container.innerHTML = list.map(product => {
    const name = language === "ar"
      ? product.name_ar || product.name
      : product.name_en || product.name_ar || product.name;

    const image = safe(getProductImage(product));
    const price = Number(product.price) || 0;
    const stock = Number(product.stock) || 0;

    return `
      <div class="card">

        <img
          src="${image}"
          alt="${safe(name)}"
          onerror="this.onerror=null;this.src='images/default.jpg';"
        >

        <h3>${safe(name)}</h3>

        <p class="price">${price} جنيه</p>

        <p>القسم: ${safe(product.category)}</p>

        <p>المتاح: ${stock}</p>

        <button
          type="button"
          data-add-id="${safe(product.id)}"
          ${stock <= 0 ? "disabled" : ""}
        >
          ${stock <= 0 ? "غير متوفر" : "أضف للسلة"}
        </button>

      </div>
    `;
  }).join("");
}

// اختيار قسم
function selectCategory(category) {
  selectedCategory = category;

  const filter = $("categoryFilter");

  if (filter) {
    filter.value = category;
  }

  updateCategoryButtons();
  displayProducts();
}

// تحديث شكل القسم المختار
function updateCategoryButtons() {
  document.querySelectorAll(".category-card").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.category === selectedCategory &&
      selectedCategory !== ""
    );
  });
}

// أزرار الأقسام
document.querySelectorAll(".category-card").forEach(button => {
  button.addEventListener("click", () => {
    selectCategory(button.dataset.category);

    $("products")?.scrollIntoView({
      behavior: "smooth"
    });
  });
});

// قائمة اختيار الأقسام
if ($("categoryFilter")) {
  $("categoryFilter").addEventListener("change", function () {
    selectCategory(this.value);
  });
}

// عرض كل المنتجات
if ($("showAllProducts")) {
  $("showAllProducts").addEventListener("click", () => {
    selectedCategory = "";

    if ($("categoryFilter")) {
      $("categoryFilter").value = "";
    }

    if ($("search")) {
      $("search").value = "";
    }

    updateCategoryButtons();
    displayProducts();
  });
}

// البحث
if ($("search")) {
  $("search").addEventListener("input", () => {
    displayProducts();
  });
}

// إضافة منتج للسلة
function addToCart(id) {
  const product = products.find(
    p => String(p.id) === String(id)
  );

  if (!product || Number(product.stock) <= 0) return;

  const item = cart.find(
    p => String(p.id) === String(id)
  );

  if (item) {
    if (item.quantity < Number(product.stock)) {
      item.quantity++;
    } else {
      alert("الكمية المطلوبة غير متوفرة");
    }
  } else {
    cart.push({
      ...product,
      quantity: 1
    });
  }

  displayCart();
}

// تعديل الكمية
function changeQuantity(id, amount) {
  const item = cart.find(
    p => String(p.id) === String(id)
  );

  if (!item) return;

  const product = products.find(
    p => String(p.id) === String(id)
  );

  if (!product) return;

  const newQuantity = item.quantity + amount;

  if (newQuantity <= 0) {
    cart = cart.filter(
      p => String(p.id) !== String(id)
    );
  } else if (newQuantity > Number(product.stock)) {
    alert("الكمية المتاحة غير كافية");
  } else {
    item.quantity = newQuantity;
  }

  displayCart();
}

// عرض السلة
function displayCart() {
  const container = $("cartItems");

  if (!container) return;

  if (!cart.length) {
    container.innerHTML = "<p>السلة فارغة</p>";
  } else {
    container.innerHTML = cart.map(item => `
      <div class="cart-item">

        <span>${safe(
          language === "ar"
            ? item.name_ar
            : item.name_en || item.name_ar
        )}</span>

        <span>${Number(item.price)} جنيه</span>

        <button type="button"
          data-change-id="${safe(item.id)}"
          data-change-amount="-1">-</button>

        <span>${item.quantity}</span>

        <button type="button"
          data-change-id="${safe(item.id)}"
          data-change-amount="1">+</button>

      </div>
    `).join("");
  }

  const total = cart.reduce(
    (sum, item) =>
      sum + Number(item.price) * item.quantity,
    0
  );

  if ($("total")) {
    $("total").textContent = total.toFixed(2);
  }
}

// أحداث أزرار المنتجات والسلة
document.addEventListener("click", event => {
  const addButton = event.target.closest("[data-add-id]");

  if (addButton) {
    addToCart(addButton.dataset.addId);
    return;
  }

  const changeButton = event.target.closest("[data-change-id]");

  if (changeButton) {
    changeQuantity(
      changeButton.dataset.changeId,
      Number(changeButton.dataset.changeAmount)
    );
  }
});

// إصدار الفاتورة
function checkout() {
  if (!cart.length) {
    alert("السلة فارغة");
    return;
  }

  for (const item of cart) {
    const product = products.find(
      p => String(p.id) === String(item.id)
    );

    if (!product || Number(product.stock) < item.quantity) {
      alert("الكمية غير متوفرة للمنتج: " + item.name_ar);
      return;
    }
  }

  const total = cart.reduce(
    (sum, item) =>
      sum + Number(item.price) * item.quantity,
    0
  );

  const invoice = {
    id: Date.now(),
    date: new Date().toLocaleString("ar-EG"),
    items: cart.map(item => ({ ...item })),
    total
  };

  cart.forEach(item => {
    const product = products.find(
      p => String(p.id) === String(item.id)
    );

    product.stock -= item.quantity;
  });

  const sales = getSavedList(SALES_KEY);
  const invoices = getSavedList(INVOICES_KEY);

  sales.push(invoice);
  invoices.push(invoice);

  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
  localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));

  saveProducts();

  if ($("invoice")) {
    $("invoice").hidden = false;

    $("invoice").innerHTML = `
      <h2>فاتورة الشراء</h2>

      <p>رقم الفاتورة: ${invoice.id}</p>

      <p>التاريخ: ${safe(invoice.date)}</p>

      ${invoice.items.map(item => `
        <p>
          ${safe(item.name_ar)}
          × ${item.quantity}
          = ${(Number(item.price) * item.quantity).toFixed(2)} جنيه
        </p>
      `).join("")}

      <h3>الإجمالي: ${total.toFixed(2)} جنيه</h3>

      <button onclick="window.print()">طباعة الفاتورة</button>
    `;

    $("invoice").scrollIntoView({
      behavior: "smooth"
    });
  }

  cart = [];

  displayCart();
  displayProducts();

  alert("تم إتمام الشراء بنجاح");
}

// زر إصدار الفاتورة
if ($("checkoutBtn")) {
  $("checkoutBtn").addEventListener("click", checkout);
}

// تشغيل النظام
loadProducts();
displayCart();