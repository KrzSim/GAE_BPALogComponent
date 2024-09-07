sap.ui.define([
    "sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator"	
],
function (Controller,Filter,FilterOperator) {
    "use strict";

    return Controller.extend("bpamonfiori01.controller.View1", {
        onInit: function () {

        },
        onFilterSpecial: function(oEvent) {
            console.log("entered onFilterSpecial...")
			var oModel = this.getOwnerComponent().getModel("srvModel");
            console.log("onFilterSpecial - oModel: ", oModel)

			const sQuery = oEvent.getParameter("query");
			console.log("sQuery: ", sQuery)
			if (sQuery) {
				const oFilter = new Filter([
					new Filter("status", FilterOperator.Contains, sQuery)
				], false);

				console.log("oFilter: ", oFilter)

				console.log("List object: ",this.byId("objList"))
				console.log("List object binding: ",this.byId("objList").getBinding("items"))

				this.byId("objList").getBinding("items").filter(oFilter);
			}
			//alert("sQuery: " + sQuery);


			// test call of action - no parameters
			const oActionODataContextBinding = oModel.bindContext("/recursiveFindAndTransferWFChildren(...)");
			oActionODataContextBinding.execute().then( function() {
				var oActionContext = oActionODataContextBinding.getBoundContext();
				console.log("oActionContext: ",oActionContext.getObject());

			}.bind(this));



/*			function fnSuccessRead (oData, oResponse) {
				console.log("..... read success callback: ");
				console.log("      oData from callback: ", oData);
				console.log("      oResponse: ", oResponse);                
            }

			function fnErrorRead (oError) {
				console.log("  ..... read ERROR callback: ", oError);
				console.log(oError.responseText);
				var a = JSON.parse(oError.responseText);
				var errDetails = a.error.innererror.errordetails; 
				console.log(errDetails);
			}

//            var sPathSuffix = "/CustomerSet(CustomerId='" + sCustomerId + "',CompCode='" + sCompanyCode + "')/";
            var sPathSuffix = "/WorkflowExecutionLogRawDB";

			oModel.read(sPathSuffix, {
				success: fnSuccessRead.bind(this),
				error: fnErrorRead
			}); */

        }


    });
});
