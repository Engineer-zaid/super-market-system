 const STORAGE_KEY = "supermarketProducts";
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
let selectedImage = "";

const $ = id => document.getElementById(id);


// حماية النصوص
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}


// قراءة البيانات
function getData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(error);
    return [];
  }
}


// حفظ المنتجات
function saveProducts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    return true;
  } catch (error) {
    console.error("Save error:", error);
    alert("مساحة التخزين غير كافية. حاول استخدام صورة أصغر.");
    return false;
  }
}


// تصنيف المنتجات القديمة
function detectCategory(product) {
  const name = (
    String(product.name_ar || "") + " " +
    String(product.name_en || "")
  ).toLowerCase();

  if (/لبن|حليب|جبن|جبنة|زبادي|قشطة|زبدة|كريمة/.test(name))
    return "الألبان والجبن";

  if (/فراخ|دجاج|لحوم|لحم|برجر|ناجتس|سمك|جمبري|تونة|رنجة|سردين/.test(name))
    return "المجمدات";

  if (/خضار|فاكه|طماطم|خيار|بطاطس|بصل|جزر|تفاح|موز|برتقال|مانجو|عنب|ليمون/.test(name))
    return "الخضروات والفاكهة";

  if (/بيبسي|ميراندا|عصير|مياه|كوكاكولا|سبرايت|فانتا|راني|مشروب|pepsi/.test(name))
    return "المشروبات";

  if (/شيبسي|دوريتوس|بسكويت|اوريو|ويفر|كادبوري|شوكولاتة|لبان|جيلي|فشار|مكسرات/.test(name))
    return "السناكس والحلويات";

  if (/زيت|سمن|صلص|معجون|خل|كاتشب|مايونيز|طحينة/.test(name))
    return "الزيوت والصلصات";

  if (/منظف|مسحوق|صابون|شامبو|كلور|مناديل|معطر|داوني|برسيل|فيري/.test(name))
    return "المنظفات";

  return "البقالة والحبوب";
}


// تحميل المنتجات
async function loadProducts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      products = JSON.parse(saved);
    } else {
      const response = await fetch("./database/products.json");

      if (!response.ok) {
        throw new Error("لم يتم العثور على products.json");
      }

      products = await response.json();
    }

    if (!Array.isArray(products)) {
      throw new Error("بيانات المنتجات غير صحيحة");
    }

    let changed = false;

    products.forEach(product => {
      if (!CATEGORIES.includes(product.category)) {
        product.category = detectCategory(product);
        changed = true;
      }
    });

    if (saved === null || changed) {
      saveProducts();
    }

    displayProducts();

  } catch (error) {
    console.error(error);

    if ($("productsTable")) {
      $("productsTable").innerHTML = `
        <tr>
          <td colspan="5">تعذر تحميل المنتجات. تأكد من ملف products.json</td>
        </tr>
      `;
    }
  }
}


// ضغط الصورة قبل حفظها
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = function(event) {
      const img = new Image();

      img.onload = function() {
        const canvas = document.createElement("canvas");

        const maxWidth = 700;
        const maxHeight = 700;

        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(
            maxWidth / width,
            maxHeight / height
          );

          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        context.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };

      img.onerror = () => reject(new Error("تعذر تحميل الصورة"));
      img.src = event.target.result;
    };

    reader.onerror = () => reject(new Error("تعذر قراءة الملف"));
    reader.readAsDataURL(file);
  });
}


// رفع صورة المنتج ومعاينتها
const imageInput = $("productImage");
const imagePreview = $("imagePreview");

if (imageInput) {
  imageInput.addEventListener("change", async function() {
    const file = this.files[0];

    if (!file) {
      selectedImage = "";

      if (imagePreview) {
        imagePreview.src = "";
        imagePreview.style.display = "none";
      }

      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("اختار ملف صورة صحيح");
      this.value = "";
      return;
    }

    try {
      selectedImage = await compressImage(file);

      if (imagePreview) {
        imagePreview.src = selectedImage;
        imagePreview.style.display = "block";
      }

    } catch (error) {
      console.error(error);
      alert("حصل خطأ أثناء قراءة الصورة");
      selectedImage = "";
      this.value = "";
    }
  });
}


// عرض المنتجات
function displayProducts() {
  const table = $("productsTable");
  if (!table) return;

  const search = $("adminSearch")
    ? $("adminSearch").value.trim().toLowerCase()
    : "";

  const category = $("adminCategoryFilter")
    ? $("adminCategoryFilter").value
    : "";

  const filtered = products.filter(product => {
    const nameAr = String(product.name_ar || "").toLowerCase();
    const nameEn = String(product.name_en || "").toLowerCase();

    return (
      (nameAr.includes(search) || nameEn.includes(search)) &&
      (!category || product.category === category)
    );
  });

  if (!filtered.length) {
    table.innerHTML = `
      <tr><td colspan="5">لا توجد منتجات مطابقة</td></tr>
    `;
  } else {
    table.innerHTML = filtered.map(product => `
      <tr>
        <td>
          ${safe(product.name_ar)}
          <br>
          <small>${safe(product.name_en)}</small>
          ${product.image ? `
            <br>
            <img
              src="${product.image}"
              alt="${safe(product.name_ar)}"
              style="width:55px;height:55px;object-fit:contain;"
            >
          ` : ""}
        </td>

        <td>${safe(product.category)}</td>
        <td>${(Number(product.price) || 0).toFixed(2)} EGP</td>
        <td>${Number(product.stock) || 0}</td>

        <td>
          <div class="actions">
            <button type="button" data-edit-id="${safe(product.id)}">تعديل</button>
            <button type="button" class="delete-btn" data-delete-id="${safe(product.id)}">حذف</button>
          </div>
        </td>
      </tr>
    `).join("");
  }

  updateStats();
}


// تحديث الإحصائيات
function updateStats() {
  if ($("productCount")) {
    $("productCount").textContent = products.length;
  }

  const stockValue = products.reduce((sum, product) => {
    return sum +
      (Number(product.price) || 0) *
      (Number(product.stock) || 0);
  }, 0);

  if ($("stockValue")) {
    $("stockValue").textContent = stockValue.toFixed(2) + " EGP";
  }

  if ($("salesCount")) {
    $("salesCount").textContent = getData(SALES_KEY).length;
  }
}


// إضافة منتج جديد
if ($("productForm")) {
  $("productForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const nameAr = $("nameAr").value.trim();
    const nameEn = $("nameEn").value.trim();
    const category = $("category").value;
    const price = Number($("price").value);
    const stock = Number($("stock").value);

    if (
      !nameAr ||
      !nameEn ||
      !CATEGORIES.includes(category) ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      alert("تأكد من إدخال جميع البيانات بشكل صحيح");
      return;
    }

    const newProduct = {
      id: Date.now(),
      name_ar: nameAr,
      name_en: nameEn,
      category,
      price,
      stock,
      image: selectedImage
    };

    products.push(newProduct);

    if (!saveProducts()) {
      products.pop();
      return;
    }

    displayProducts();

    this.reset();
    selectedImage = "";

    if (imagePreview) {
      imagePreview.src = "";
      imagePreview.style.display = "none";
    }

    alert("تمت إضافة المنتج بنجاح");
  });
}


// تعديل المنتج
function editProduct(id) {
  const product = products.find(p => String(p.id) === String(id));
  if (!product) return;

  const nameAr = prompt("اسم المنتج بالعربي:", product.name_ar);
  if (nameAr === null) return;

  const nameEn = prompt("اسم المنتج بالإنجليزي:", product.name_en);
  if (nameEn === null) return;

  const category = prompt(
    "اكتب القسم كما هو:\n" + CATEGORIES.join("\n"),
    product.category
  );

  if (category === null) return;

  if (!CATEGORIES.includes(category.trim())) {
    alert("القسم غير صحيح");
    return;
  }

  const newPrice = prompt("السعر الجديد:", product.price);
  if (newPrice === null) return;

  const price = Number(newPrice);
  if (newPrice.trim() === "" || !Number.isFinite(price) || price < 0) {
    alert("السعر غير صحيح");
    return;
  }

  const newStock = prompt("الكمية الجديدة:", product.stock);
  if (newStock === null) return;

  const stock = Number(newStock);
  if (newStock.trim() === "" || !Number.isInteger(stock) || stock < 0) {
    alert("الكمية غير صحيحة");
    return;
  }

  if (!nameAr.trim() || !nameEn.trim()) {
    alert("اسم المنتج مطلوب");
    return;
  }

  const oldProduct = { ...product };

  product.name_ar = nameAr.trim();
  product.name_en = nameEn.trim();
  product.category = category.trim();
  product.price = price;
  product.stock = stock;

  if (!saveProducts()) {
    Object.assign(product, oldProduct);
    return;
  }

  displayProducts();
  alert("تم تعديل المنتج بنجاح");
}


// حذف المنتج
function deleteProduct(id) {
  if (!confirm("هل أنت متأكد من حذف المنتج؟")) return;

  const oldProducts = [...products];

  products = products.filter(p => String(p.id) !== String(id));

  if (!saveProducts()) {
    products = oldProducts;
    return;
  }

  displayProducts();
  alert("تم حذف المنتج");
}


// أزرار التعديل والحذف
if ($("productsTable")) {
  $("productsTable").addEventListener("click", function(event) {
    const editButton = event.target.closest("[data-edit-id]");
    const deleteButton = event.target.closest("[data-delete-id]");

    if (editButton) editProduct(editButton.dataset.editId);
    if (deleteButton) deleteProduct(deleteButton.dataset.deleteId);
  });
}


// البحث
if ($("adminSearch")) {
  $("adminSearch").addEventListener("input", displayProducts);
}


// فلترة الأقسام
if ($("adminCategoryFilter")) {
  $("adminCategoryFilter").addEventListener("change", displayProducts);
}


// عرض الفواتير
function displayInvoices() {
  const table = $("invoicesTable");
  if (!table) return;

  const invoices = getData(INVOICES_KEY);

  if (!invoices.length) {
    table.innerHTML = `
      <tr><td colspan="4">لا توجد فواتير حتى الآن</td></tr>
    `;
    return;
  }

  table.innerHTML = invoices.slice().reverse().map(invoice => {
    const id = invoice.id ?? invoice.invoice_id ?? "";
    const date = invoice.date || "";
    const total = Number(invoice.total) || 0;

    return `
      <tr>
        <td>${safe(id)}</td>
        <td>${safe(date)}</td>
        <td>${total.toFixed(2)} EGP</td>
        <td>
          <button type="button" data-invoice-id="${safe(id)}">
            التفاصيل
          </button>
        </td>
      </tr>
    `;
  }).join("");
}


// تفاصيل الفاتورة
function showInvoiceDetails(id) {
  const invoices = getData(INVOICES_KEY);

  const invoice = invoices.find(item =>
    String(item.id ?? item.invoice_id) === String(id)
  );

  if (!invoice) return;

  const details = (invoice.items || []).map(item => {
    const name =
      item.name_ar ||
      item.product_name_ar ||
      item.name ||
      "منتج";

    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;

    const subtotal = item.subtotal !== undefined
      ? Number(item.subtotal)
      : price * quantity;

    return `${name} × ${quantity} = ${subtotal.toFixed(2)} EGP`;
  }).join("\n");

  alert(
    "رقم الفاتورة: " + (invoice.id ?? invoice.invoice_id) +
    "\nالتاريخ: " + (invoice.date || "") +
    "\n\n" + details +
    "\n\nالإجمالي: " + (Number(invoice.total) || 0) + " EGP"
  );
}


// زر تفاصيل الفواتير
if ($("invoicesTable")) {
  $("invoicesTable").addEventListener("click", function(event) {
    const button = event.target.closest("[data-invoice-id]");

    if (button) {
      showInvoiceDetails(button.dataset.invoiceId);
    }
  });
}


// تشغيل لوحة التحكم
async function startDashboard() {
  await loadProducts();
  displayInvoices();
}

startDashboard();
const testImage = document.getElementById("productImage");

if (testImage) {
  testImage.addEventListener("change", function () {
    const file = this.files[0];

    if (file) {
      alert("تم اختيار الصورة: " + file.name);
    } else {
      alert("لم يتم اختيار صورة");
    }
  });
} else {
  alert("لم يتم العثور على زر اختيار الصورة");
}