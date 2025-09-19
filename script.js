const form = document.getElementById("expense-form");
const tableBody = document.querySelector("#expense-table tbody");
const filterCategory = document.getElementById("filter-category");
const searchInput = document.getElementById("search");
const categoryCtx = document.getElementById("categoryChart").getContext("2d");
const monthlyCtx = document.getElementById("monthlyChart").getContext("2d");

let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let categoryChart, monthlyChart;

// ---------- Theme Handling ----------
const themeToggle = document.getElementById("toggle-theme");

function applyTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "☀️ Light Mode";
  } else {
    document.body.classList.remove("dark");
    themeToggle.textContent = "🌙 Dark Mode";
  }
  localStorage.setItem("theme", theme);
  renderAll();
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const newTheme = document.body.classList.contains("dark") ? "light" : "dark";
    applyTheme(newTheme);
  });
}

(function initTheme() {
  let saved = localStorage.getItem("theme");
  if (!saved) {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    saved = prefersDark ? "dark" : "light";
  }
  applyTheme(saved);
})();

// ---------- Main Functions ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const expense = {
    date: document.getElementById("date").value,
    category: document.getElementById("category").value,
    amount: parseFloat(document.getElementById("amount").value),
    note: document.getElementById("note").value,
  };
  expenses.push(expense);
  localStorage.setItem("expenses", JSON.stringify(expenses));
  form.reset();
  renderAll();
});

function renderAll() {
  renderTable();
  renderCharts();
  populateCategories();
}

function renderTable() {
  tableBody.innerHTML = "";
  const search = searchInput.value.toLowerCase();
  const filter = filterCategory.value;

  expenses
    .filter(
      (e) =>
        (!filter || e.category === filter) &&
        e.note.toLowerCase().includes(search)
    )
    .forEach((exp, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${exp.date}</td>
        <td>${exp.category}</td>
        <td>₹${exp.amount}</td>
        <td>${exp.note}</td>
        <td><button class="delete-btn" onclick="deleteExpense(${index})">X</button></td>
      `;
      tableBody.appendChild(row);
    });
}

function deleteExpense(index) {
  expenses.splice(index, 1);
  localStorage.setItem("expenses", JSON.stringify(expenses));
  renderAll();
}

function renderCharts() {
  if (categoryChart) categoryChart.destroy();
  if (monthlyChart) monthlyChart.destroy();

  const categoryTotals = {};
  const monthlyTotals = {};

  expenses.forEach((exp) => {
    categoryTotals[exp.category] =
      (categoryTotals[exp.category] || 0) + exp.amount;
    const month = exp.date.slice(0, 7);
    monthlyTotals[month] = (monthlyTotals[month] || 0) + exp.amount;
  });

  const totalAmount = Object.values(categoryTotals).reduce((a, b) => a + b, 0);

  const colors = [
    createGradient("#FF6B6B", "#FF8E53"),
    createGradient("#36D1DC", "#5B86E5"),
    createGradient("#F7971E", "#FFD200"),
    createGradient("#56ab2f", "#a8e063"),
    createGradient("#8360c3", "#2ebf91"),
    createGradient("#fc4a1a", "#f7b733"),
  ];

  categoryChart = new Chart(categoryCtx, {
    type: "doughnut",
    data: {
      labels: Object.keys(categoryTotals),
      datasets: [
        {
          data: Object.values(categoryTotals),
          backgroundColor: colors,
          hoverOffset: 20,
          borderWidth: 3,
          borderColor: "#fff",
        },
      ],
    },
    options: {
      responsive: true,
      cutout: "70%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: document.body.classList.contains("dark") ? "#fff" : "#333",
          },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ₹${ctx.parsed}`,
          },
        },
      },
      animation: { animateRotate: true, animateScale: true },
    },
    plugins: [
      {
        id: "centerText",
        afterDraw(chart) {
          const { ctx, chartArea: { width, height } } = chart;
          ctx.save();
          ctx.font = "bold 18px Segoe UI";
          ctx.fillStyle = document.body.classList.contains("dark")
            ? "#fff"
            : "#333";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`₹${totalAmount}`, width / 2, height / 2);
          ctx.font = "normal 12px Segoe UI";
          ctx.fillText("Total Spent", width / 2, height / 2 + 20);
        },
      },
    ],
  });

  const gradient = monthlyCtx.createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, "rgba(54, 162, 235, 0.8)");
  gradient.addColorStop(1, "rgba(54, 162, 235, 0.2)");

  monthlyChart = new Chart(monthlyCtx, {
    type: "bar",
    data: {
      labels: Object.keys(monthlyTotals),
      datasets: [
        {
          label: "Monthly Expenses",
          data: Object.values(monthlyTotals),
          backgroundColor: gradient,
          borderRadius: 10,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } },
      animation: { duration: 1000, easing: "easeOutElastic" },
    },
  });
}

function populateCategories() {
  const uniqueCategories = [...new Set(expenses.map((e) => e.category))];
  filterCategory.innerHTML = '<option value="">All Categories</option>';
  uniqueCategories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    filterCategory.appendChild(option);
  });
}

function createGradient(c1, c2) {
  const gradient = categoryCtx.createLinearGradient(0, 0, 200, 200);
  gradient.addColorStop(0, c1);
  gradient.addColorStop(1, c2);
  return gradient;
}

filterCategory.addEventListener("change", renderTable);
searchInput.addEventListener("input", renderTable);

renderAll();
