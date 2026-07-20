document.addEventListener("DOMContentLoaded", function () {
  if (document.querySelectorAll(".op-list").length > 0) {
    showAllList();
  }

  // if (document.querySelectorAll(".failureInfoWrap").length > 0) {
  //   objectInputShow();
  //   faultInputShow();
  //   addFaultRcord();
  //   rootActionPopup();
  // }

  if (document.querySelectorAll(".popup_rootCause").length > 0) {
    addRootCauseRow2();
    addActionRow2();
  }

 

  if (document.querySelectorAll(".tabWrap").length > 0) {
    rootActionPopup2();
    RCAtabs();
  }

  // if (document.querySelectorAll(".popup_breakDown").length > 0) {
  //   setTimeout(function(){
  //     materialHistoryPopup();
  //   },500)
  // }
});

// window.addEventListener("load", function () {});

// function rootActionPopup() {
//   document.querySelectorAll(".btnAddRCA").forEach(function (element) {
//     element.addEventListener("click", function () {
//       document.querySelector(".popup_rootCause").classList.add("show");
//       document.querySelector(".overlay").classList.add("show");
//       document.body.classList.add("noScroll");
//     });
//   });

//   //close popup
//   document.querySelectorAll(".js-poupClose").forEach(function (element) {
//     element.addEventListener("click", function () {
//       document.querySelector(".popup_rootCause").classList.remove("show");
//       document.querySelector(".overlay").classList.remove("show");
//       document.body.classList.remove("noScroll");
//     });
//   });
// }

function rootActionPopup2() {
  document.querySelectorAll(".btnAddRCA2").forEach(function (element) {
    element.addEventListener("click", function () {
      document
        .querySelector(".popup_rootCause.tabOption")
        .classList.add("show");
      document.querySelector(".overlay").classList.add("show");
      document.body.classList.add("noScroll");
    });
  });

  //close popup
  document.querySelectorAll(".js-poupClose").forEach(function (element) {
    element.addEventListener("click", function () {
      document
        .querySelector(".popup_rootCause.tabOption")
        .classList.remove("show");
      document.querySelector(".overlay").classList.remove("show");
      document.body.classList.remove("noScroll");
    });
  });
}

function showAllList() {
  var nos = 3;
  var list = document.querySelectorAll(".op-list li").length;
  document.querySelectorAll(".op-list li").forEach(function (element, index) {
    if (index < nos) {
      element.style.display = "block";
    }
  });

  document.querySelector(".btnViewAll").addEventListener("click", function (e) {
    e.preventDefault();
    if (list > nos) {
      document.querySelectorAll(".op-list li").forEach(function (element) {
        element.style.display = "block";
      });
      this.style.display = "none";
    }
  });
}



function RCAtabs() {
  var tabButtons = document.querySelectorAll(".tab");
  var tabContents = document.querySelectorAll(".tabContent");
  addRootCauseRow2();
  addActionRow2();
  tabButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var targetTab = button.getAttribute("data-tab");

      tabButtons.forEach(function (btn) {
        btn.classList.remove("active");
      });

      tabContents.forEach(function (content) {
        content.style.display = "none";
      });

      button.classList.add("active");
      document.getElementById(targetTab).style.display = "block";
    });
  });
}

//for tab option
function addRootCauseRow2() {
  var btnAdd = document.querySelector(".btnAddRoot2");
  btnAdd.addEventListener("click", function (e) {
    var newRow = document.createElement("tr");
    newRow.innerHTML =
      '<td><div class="inputField"><select class="selRootCause"><option>Select your root cause</option><option>option_01</option><option>option_02</option><option>option_03</option><option value="others">Others</option></select></div></td><td><div class="inputField"><input type="text" placeholder=""/></div></td>';
    document.querySelector(".tblRoot2 table tbody").appendChild(newRow);
  });
}

function addActionRow2() {
  var btnAdd = document.querySelector(".btnAddAction2");
  btnAdd.addEventListener("click", function () {
    var newRow = document.createElement("tr");
    newRow.innerHTML =
      '<td><div class="inputField"><select class="selRootCause"><option>Select your root cause</option><option>option_01</option><option>option_02</option><option>option_03</option><option value="others">Others</option></select></div></td><td><div class="inputField"><input type="text" placeholder=""/></div></td>';
    document.querySelector(".tblAction2 table tbody").appendChild(newRow);
  });
}

// function materialHistoryPopup() {
//   var btnMaterial = document.querySelector(".btnMaterial .btnOutline");
//   btnMaterial.addEventListener("click", function () {
//     alert('1');
//     document.querySelector(".popup_breakDown").classList.add("show");
//     document.querySelector(".overlay").classList.add("show");
//     document.body.classList.add("noScroll");
//   });

//   var btnMaterial = document.querySelector(".popup_breakDown .js-poupClose");
//   btnMaterial.addEventListener("click", function () {
//     document.querySelector(".popup_breakDown").classList.remove("show");
//     document.querySelector(".overlay").classList.remove("show");
//     document.body.classList.remove("noScroll");
//   });
// }
