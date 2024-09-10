sap.ui.define([
    "sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator"	
],
function (Controller,Filter,FilterOperator) {
    "use strict";

    return Controller.extend("bpamonfiori01.controller.Detail", {
        onInit: function () {
            console.log("...ENTERED Detail view !")
        }
    }
}