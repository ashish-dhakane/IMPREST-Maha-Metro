$(document).ready(function () {
  var listItems = [];
  $(".btnAddDescription").click(function () {
    var inputValue = $("#txtDescription").val();
    if (inputValue.trim() === "") {
      $(".op-description .errorMsg").show();
      return;
    }

    $("#txtDescription").on("keydown", function () {
      $(".op-description .errorMsg").hide();
    });

    listItems.push(inputValue);
    $("#txtDescription").val("");

    if (listItems.length <= 3) {
      $("#op-list").append("<li>" + inputValue + "</li>");
    } else {
      $("#op-list").append('<li class="hidden">' + inputValue + "</li>");
    }

    if (listItems.length > 3 && $("#op-list li.hidden").length > 0) {
      $("#viewMore").show();
    } else {
      $("#viewMore").hide();
    }
  });

  $("#viewMore").click(function () {
    $("#op-list li.hidden").slice(0, 3).removeClass("hidden");
    if ($("#op-list li.hidden").length === 0) {
      $("#viewMore").hide();
    }
  });
});

$(window).on("load", function () {
  $(".customDropdown select").select2();
});
