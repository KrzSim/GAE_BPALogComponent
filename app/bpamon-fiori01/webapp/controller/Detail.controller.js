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
            var sIdPassed =  oEvent.getParameter("arguments").id
            console.log("argument id", sIdPassed)

            // get oModel
			//var oModel = this.getOwnerComponent().getModel("srvModel");

// option A) bindElement

            var element = this.getView().byId("idObjectHeader")
            console.log("element: ", element)

            //element.bindElement("srvModel>/WFHeaderNormDB");
            //element.bindProperty("title", "id");
 
            //binding="{srvModel>/TaskHeaderNormDB('a0d77472-06b0-11ef-bff6-eeee0a856c2f')}"

            element.bindElement({
                path: "/TaskHeaderNormDB('" + oEvent.getParameter("arguments").id + "')",
                model: "srvModel"
            }); 
            //element.bindProperty("title", "{id}");



            // -------------------------------------------------------------
            //            element.setBindingContext

//            element.bindElement({
//                path: "srvModel>/WFHeaderNormDB/" + oEvent.getParameter("arguments").id
//            });

/*            element.bindElement({
                path: "srvModel>/WorkflowInstanceRawDB/98593aa8-06b0-11ef-bce9-eeee0a809977"
            });   */



// option B) bindContext
// **********************

//            var oViewModel = new sap.ui.model.json.JSONModel()
//            this.getView().setModel(oViewModel, "ViewModel")

/*            var oViewModel = new ODataModel({
                serviceUrl : "/odata/bpa/customBpaMonitor/"
            });
            this.getView().setModel(oModel)
            const oODataContextBinding = oModel.bindContext("/")
*/

        }

    });
});