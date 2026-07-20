$(document).ready(function () {
  /* mobile accordion start*/
  $(".mb-accordion").on("click", ".accord-heading", function () {
    $(this).toggleClass("active").next().slideToggle();

    $(".accord-content").not($(this).next()).slideUp(300);

    $(this).siblings().removeClass("active");
  });
  /* mobile accordion end*/
});
// Pie Chart
var pieData = {
  labels: [
    "Motoring not possible",
    "LATS HMI Flickering",
    "AP Down",
    "ATP cross on HMI",
    "Rout not fire automatically",
    "Point flashing in normal direction",
    "Speed supervision violation",
    "Radio loss symbol",
    "EB activated showing",
  ],
  datasets: [
    {
      data: [10, 20, 15, 5, 12, 8, 18, 7, 9],
      backgroundColor: [
        "#FF9F40",
        "#FF6384",
        "#FF9F40",
        "#FFCD56",
        "#4BC0C0",
        "#36A2EB",
        "#9966FF",
        "#C9CBCF",
        "#FF9F40",
      ],
    },
  ],
};

var pieOptions = {
  responsive: true,
  cutout: 60,
  plugins: {
    legend: {
      display: true,
      position: "bottom",
    },
    tooltip: {
      callbacks: {
        label: function (context) {
          var label = context.label || "";
          if (label) {
            label += ": ";
          }
          label += context.formattedValue || "";
          return label;
        },
      },
    },
  },
};

var pieChart = new Chart(document.getElementById("pieChart"), {
  type: "pie",
  data: pieData,
  options: pieOptions,
});

// Line Chart
var lineData = {
  labels: ["January", "February", "March", "April", "May", "June", "July"],
  datasets: [
    {
      label: "Data",
      data: [10, 20, 15, 25, 30, 20, 35],
      borderColor: "#36A2EB",
      fill: false,
    },
    {
      label: "Data",
      data: [40, 30, 45, 25, 45, 50, 60],
      borderColor: "#ff6384",
      fill: false,
    },
  ],
};

var lineOptions = {
  responsive: true,
};

var lineChart = new Chart(document.getElementById("lineChart"), {
  type: "line",
  data: lineData,
  options: lineOptions,
});
// Bar Chart
var barData = {
  labels: ["Item 1", "Item 2", "Item 3", "Item 4"],
  datasets: [
    {
      label: "Data",
      data: [15, 30, 10, 25],
      backgroundColor: "#00df96",
      borderColor: "#00df96",
      borderWidth: 1,
    },
    {
      label: "Data 1",
      data: [10, 50, 30, 60],
      backgroundColor: "#0094fe",
      borderColor: "#0094fe",
      borderWidth: 1,
    },
  ],
};

var barOptions = {
  responsive: true,
  scales: {
    xAxes: [
      {
        ticks: {
          autoSkip: false,
          maxRotation: 90,
          minRotation: 90,
        },
      },
    ],
  },
};

var barChart = new Chart(document.getElementById("barChart"), {
  type: "bar",
  data: barData,
  options: barOptions,
});
