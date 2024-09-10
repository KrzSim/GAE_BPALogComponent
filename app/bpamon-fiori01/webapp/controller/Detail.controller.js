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
			const oRouter = this.getOwnerComponent().getRouter();
			oRouter.getRoute("Detail").attachPatternMatched(this.onObjectMatched, this);            
        },

        onObjectMatched: function (oEvent) {
            console.log("Detail controller - onObjectMatched entered.")
            console.log("name: ", oEvent.getParameter("name"))
            console.log("parameters: ", oEvent.getParameter("arguments"))
            var temp =  oEvent.getParameter("arguments").id
            console.log("argument id", temp)
        }

    });
});