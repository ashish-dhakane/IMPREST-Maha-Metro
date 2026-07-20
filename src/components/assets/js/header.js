

$("#notifyButton").on("click", function(event) {
    event.stopPropagation();
    $("#notifyDropDown").toggleClass("active");
});

$(".notifyRemove").on("click", function(event) {
    var notifyInfo = $(event.target).closest(".notifyInfo");
    notifyInfo.remove();
    if ($("#notifyDropDown .notifyInfo").length === 0) {
        $("#notifyButton").removeClass("active");
        $(".notifyEmpty").addClass("show");
    }
    event.stopPropagation();
});

$(document).on("click", function(event) {
    var target = event.target;
    if (target !== $("#notifyButton")[0] && target !== $("#notifyDropDown")[0]) {
        $("#notifyDropDown").removeClass("active");
    }
});
$(".imgWrap").on("click", function(event) {
    event.stopPropagation();
    $(".userProfileMenu").toggleClass("active");
});

$(document).on("click", function(event) {
    const target = event.target;
    if (!$(".imgWrap").is(target) && !$(".userProfileMenu").is(target)) {
        $(".userProfileMenu").removeClass("active");
    }
});
$(".icon-search").on("click", function() {
    $(".searchWrap").toggleClass("active");
});

$(".clear").on("click", function() {
    $("#search").val("");
    $(".clear").removeClass("active");
});

$(document).on("click", function(event) {
    if (!$(".searchWrap").is(event.target) && !$(".icon-search").is(event.target)) {
        $(".searchWrap").removeClass("active");
    }
});

$("#search").on("input", function() {
    if ($(this).val() !== "") {
        $(".clear").addClass("active");
    } else {
        $(".clear").removeClass("active");
    }
});

$(".clear").on("click", function() {
    if ($("#search").val() === "") {
        $(".clear").removeClass("active");
    }
});