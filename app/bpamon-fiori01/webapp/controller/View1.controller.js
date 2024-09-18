sap.ui.define([
    "sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator"	
],
function (Controller,Filter,FilterOperator) {
    "use strict";

    return Controller.extend("bpamonfiori01.controller.View1", {

        onInit: function () {

// set view model data for test
//var path = jQuery.sap.getModulePath("mytable", "/model/product.json");
//var oModel = new sap.ui.model.json.JSONModel(path);

			let oLogDataNodes = [
				{
					"NodeID": "1",
					"HierarchyLevel": "0",
					"Description": "1",
					"ParentNodeID": "",
					"DrillState": "expanded"
				},
				{
					"NodeID": "2",
					"HierarchyLevel": "0",
					"Description": "2",
					"ParentNodeID": "",
					"DrillState": "expanded"
				},
				{
					"NodeID": "3",
					"HierarchyLevel": "0",
					"Description": "3",
					"ParentNodeID": "",
					"DrillState": "expanded"
				},
				{
					"NodeID": "4",
					"HierarchyLevel": "1",
					"Description": "1.1",
					"ParentNodeID": "1",
					"DrillState": "leaf"
				},
				{
					"NodeID": "5",
					"HierarchyLevel": "1",
					"Description": "1.2",
					"ParentNodeID": "1",
					"DrillState": "expanded"
				}
			];

			let oDeepLogData = this.transformLogDataToTreeFormat(oLogDataNodes);
			console.log("oDeepLogData: ", oDeepLogData)
			let oLogNodesModel = new sap.ui.model.json.JSONModel();
			oLogNodesModel.setData({ nodeRoot: { children: oDeepLogData } });
			this.getOwnerComponent().setModel(oLogNodesModel, "logNodesModel");

			console.log("view controller - nodeModel: ", this.getOwnerComponent().getModel("nodeModel"))
			console.log("view controller - logNodesModel: ", this.getOwnerComponent().getModel("logNodesModel"))

/*			var element = this.getView().byId("treeTable")
			element.bindElement({
				path: "/",
				model: "treeModel"
			}); */
        },

/* 					"NodeID": 5,
					"HierarchyLevel": 1,
					"Description": "1.2",
					"ParentNodeID": 1,
					"DrillState": "expanded"*/	

		transformLogDataToTreeFormat: function (nodesIn) {
			var nodes = [];		//'deep' object structure
			var nodeMap = {};	//'map', each node is an attribute

			if (nodesIn) {
				var nodeOut;
				var parentId;

				for (var i = 0; i < nodesIn.length; i++) {
					var nodeIn = nodesIn[i];
					nodeOut = {
						NodeID: nodeIn.NodeID, 		// TODO:
						Description: nodeIn.Description,  // TODO:
						HierarchyLevel: nodeIn.HierarchyLevel,	// TODO:
						children: []
					};

					parentId = nodeIn.ParentNodeID; // TODO:
					if (parentId && parentId.length > 0) {
						console.log("we have a parent: ", parentId)
						//we have a parent, add the node there
						//NB because object references are used, changing the node
						//in the nodeMap changes it in the nodes array too
						//(we rely on parents always appearing before their children)
						var parent = nodeMap[nodeIn.ParentNodeID];	// TODO:

						if (parent) {
							parent.children.push(nodeOut);
						}
					} else {
						//there is no parent, must be top level
						nodes.push(nodeOut);
					}
					//add the node to the node map, which is a simple 1-level list of all nodes
					nodeMap[nodeOut.NodeID] = nodeOut; // TODO:
				}
			}

			return nodes;
		},

		onPress: function(oEvent) {
			console.log("...onPress() pressed")

			const oRouter = this.getOwnerComponent().getRouter();
			var itemContext = oEvent.getSource().getBindingContext("srvModel");
			var sTaskId = itemContext.getProperty("id");
			console.log("id from itemContext: ", sTaskId)

			//oRouter.navTo("Detail", { id: sTaskId });

			var element = this.getView().byId("idMainObjectHeader")
			console.log("element: ", element)

			element.bindElement({
				path: "/TaskHeaderNormDB('" + sTaskId + "')",
				model: "srvModel"
			}); 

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

			// calling Action with PARAMETERS
			const oActionODataContextBinding = oModel.bindContext("/deltaLoadSingleWorkflow(...)");
			const sSubWorkflowId = "9b10e18c-fbf8-11ee-a9ad-eeee0a85e4e6"
			oActionODataContextBinding.setParameter("subWorkflowId", sSubWorkflowId)

			oActionODataContextBinding.execute().then( function() {
				var oActionContext = oActionODataContextBinding.getBoundContext();
				console.log("oActionContext: ",oActionContext.getObject());
				alert(oActionContext.getObject().value);
			}.bind(this));


			// THIS WORKS, but uses NO input params. commented out for now. 
			// test call of action - NO PARAMETERS
/*			const oActionODataContextBinding = oModel.bindContext("/recursiveFindAndTransferWFChildren(...)");
			oActionODataContextBinding.execute().then( function() {
				var oActionContext = oActionODataContextBinding.getBoundContext();
				console.log("oActionContext: ",oActionContext.getObject());

			}.bind(this));
*/
        }


    });
});
