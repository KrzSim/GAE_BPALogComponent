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
		onPress: function(oEvent) {
			console.log("...onPress() pressed")

			const oRouter = this.getOwnerComponent().getRouter();
			var itemContext = oEvent.getSource().getBindingContext("srvModel");
			console.log("itemContext: ", itemContext);
			var taskId = itemContext.getProperty("id");
			console.log("id from itemContext: ", taskId)

			oRouter.navTo("Detail", { id: taskId });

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
/*			const oActionODataContextBinding = oModel.bindContext("/recursiveFindAndTransferWFChildren(...)");
			oActionODataContextBinding.execute().then( function() {
				var oActionContext = oActionODataContextBinding.getBoundContext();
				console.log("oActionContext: ",oActionContext.getObject());

			}.bind(this));
*/
        }


    });
});
