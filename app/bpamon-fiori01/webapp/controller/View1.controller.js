sap.ui.define([
    "sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",	
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/FilterType",
	"sap/ui/model/Sorter"
],
function (Controller,JSONModel,Filter,FilterOperator,FilterType,Sorter) {
    "use strict";

    return Controller.extend("bpamonfiori01.controller.View1", {

        onInit: function () {

			this.oModel = new JSONModel();
			this.oModel.loadData(sap.ui.require.toUrl("bpamonfiori01/model/valuehelpModel.json"), null, false);
			this.getView().setModel(this.oModel);

			this.applyData = this.applyData.bind(this);
			this.fetchData = this.fetchData.bind(this);
			this.getFiltersWithValues = this.getFiltersWithValues.bind(this);

			this.oFilterBar = this.getView().byId("filterbar");
			this.oTable = this.getView().byId("idTaskTable");
			this.sDocumentFilterValue = ""

			// TRY TO SET DEFAULT status VALUE 
			var oFilterGroupItems = this.oFilterBar.getFilterGroupItems()
			console.log("oFilterGroupItems: ", oFilterGroupItems)
			var initResult = oFilterGroupItems.reduce(function (aResult, oFilterGroupItem) {
				console.log("getFilterGroupItems - oFilterGroupItem: ", oFilterGroupItem)
				console.log("getFilterGroupItems - oFilterGroupItemgetName: ", oFilterGroupItem.getName())				
				console.log("getFilterGroupItems - aResult: ", aResult)
				var oControl = oFilterGroupItem.getControl()
				oControl.setSelectedKeys()			
			})
			console.log("initResult: ", initResult)

/*			var oControl = oFilterGroupItem.getControl()
			var aSelectedKeys = oControl.getSelectedKeys()   */

		},

		onSearch: function (oEvent) {
			console.log("entered onSearch, event:", oEvent ? oEvent.getId() : "none");
			
			// Collect all active filters from FilterBar
			var aFilters = [];
			var oFilterBar = this.oFilterBar;
			
			// Get all filter group items
			var aFilterGroupItems = oFilterBar.getFilterGroupItems();
			
			aFilterGroupItems.forEach(function(oFilterGroupItem){
				var oControl = oFilterGroupItem.getControl();
				var aSelectedKeys = oControl.getSelectedKeys();
				var sFilterName = oFilterGroupItem.getName();
				
				console.log("Filter '" + sFilterName + "' selected keys:", aSelectedKeys);
				
				if (aSelectedKeys.length > 0) {
					// Create individual filters for each selected value
					// Multiple selections are OR'd together within the same filter field
					var aFieldFilters = aSelectedKeys.map(function(sValue) {
						return new Filter({
							path: sFilterName,
							operator: FilterOperator.EQ,
							value1: sValue
						});
					});
					
					// Add all selected values as OR condition for this field
					if (aFieldFilters.length > 1) {
						aFilters.push(new Filter({
							filters: aFieldFilters,
							and: false  // OR condition for multiple values in same field
						}));
					} else {
						aFilters.push(aFieldFilters[0]);
					}
				}
			});
			
			// Add document number filter if provided
			if (oEvent && oEvent.getId && oEvent.getId() === 'liveChange') {
				var sDocQuery = oEvent.getSource().getValue();
				if (sDocQuery && sDocQuery.length > 0) {
					aFilters.push(new Filter("documentNr", FilterOperator.Contains, sDocQuery));
					this.sDocumentFilterValue = sDocQuery;
				}
			} else if (this.sDocumentFilterValue && this.sDocumentFilterValue.length > 0) {
				aFilters.push(new Filter("documentNr", FilterOperator.Contains, this.sDocumentFilterValue));
			}
			
			console.log("Final filters to apply:", aFilters.length, "filter(s)");
			
			// Rebuild the table binding with the new filters
			// For OData v4 server-mode, we need to temporarily set the filters and rebind
			var oBinding = this.oTable.getBinding("items");
			if (oBinding) {
				// Clear any existing filters first
				oBinding.filter([], "Control");
				
				// Now apply the new filters - they will be sent as OData $filter parameters
				if (aFilters.length > 0) {
					oBinding.filter(aFilters);
					console.log("✅ Filters applied to OData binding");
				} else {
					console.log("✅ All filters cleared");
				}
				
				// Refresh the binding to fetch data from backend with new filters
				oBinding.refresh();
			} else {
				console.warn("⚠️ No table binding found");
			}
			
			this.oTable.setShowOverlay(false);
		},

		onSelectionChange: function (oEvent) {
			console.log("onSelectionChange fired");
			// Trigger search whenever filter selection changes
			this.onSearch();
		},
		onFilterChange: function () {
			console.log("onFilterChange entered - triggering search");
			this.onSearch();
		},
		_updateLabelsAndTable: function () {
			console.log("_updateLabelsAndTable entered...")
////			this.oExpandedLabel.setText(this.getFormattedSummaryTextExpanded());
////			this.oSnappedLabel.setText(this.getFormattedSummaryText());
//			this.oTable.setShowOverlay(true);
		},

		fetchData: function () {
			var aData = this.oFilterBar.getAllFilterItems().reduce(function (aResult, oFilterItem) {
				aResult.push({
					groupName: oFilterItem.getGroupName(),
					fieldName: oFilterItem.getName(),
					fieldData: oFilterItem.getControl().getSelectedKeys()
				});

				return aResult;
			}, []);

			return aData;
		},

		applyData: function (aData) {
			aData.forEach(function (oDataObject) {
				var oControl = this.oFilterBar.determineControlByName(oDataObject.fieldName, oDataObject.groupName);
				oControl.setSelectedKeys(oDataObject.fieldData);
			}, this);
		},

		getFiltersWithValues: function () {
			var aFiltersWithValue = this.oFilterBar.getFilterGroupItems().reduce(function (aResult, oFilterGroupItem) {
				var oControl = oFilterGroupItem.getControl();

				if (oControl && oControl.getSelectedKeys && oControl.getSelectedKeys().length > 0) {
					aResult.push(oFilterGroupItem);
				}

				return aResult;
			}, []);

			return aFiltersWithValue;
		},

		onPressTask: function(oEvent) {
			console.log("...onPressTask() pressed")

			const oRouter = this.getOwnerComponent().getRouter();
			var itemContext = oEvent.getSource().getBindingContext("srvModel");
			var sTaskId = itemContext.getProperty("id");
			console.log("task id from itemContext: ", sTaskId)

			// INFO: removed navigation to detail screen
			//oRouter.navTo("Detail", { id: sTaskId });

			var element = this.getView().byId("idMainObjectHeader")
			console.log("element: ", element)

			element.bindElement({
				path: "/TaskHeaderNormDB('" + sTaskId + "')",
				model: "srvModel"
			}); 
		},

		onPressWorkflow: function(oEvent) {
			const oRouter = this.getOwnerComponent().getRouter();
			var itemContext = oEvent.getSource().getBindingContext("srvModel");
			var sWorkflowId = itemContext.getProperty("id");
			console.log("WF id from itemContext: ", sWorkflowId)

			// Load WF generic context data for selected workflow
			this.loadWFGenContextData(sWorkflowId)


			// INFO: removed navigation to detail screen
			//oRouter.navTo("Detail", { id: sTaskId });

/*			var element = this.getView().byId("idMainObjectHeader")
			console.log("element: ", element)

			element.bindElement({
				path: "/TaskHeaderNormDB('" + sTaskId + "')",
				model: "srvModel"
			}); */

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
        },		

		loadWFGenContextData: function (sWorkflowId) {
			console.log("entered loadWFGenContextData ")
			var that = this;
			
			// *** USE CAP service data ***
			let oSrvModel = this.getOwnerComponent().getModel("srvModel")
			let aObjects = []
			const filters = [new Filter("workflow_id", FilterOperator.Contains, sWorkflowId)];
			var oListBinding = oSrvModel.bindList("/WorkflowGenContextNormDB").filter(filters).sort([new Sorter("hierarchyLevel")])

/*			// Test TASKS Gen Context hierarchy - BEGIN: 
			sWorkflowId = "a0057e47-06b0-11ef-8914-eeee0a93fe65"
			const filters = [new Filter("task_id", FilterOperator.Contains, sWorkflowId)];
			var oListBinding = oSrvModel.bindList("/TaskGenContextNormDB").filter(filters).sort([new Sorter("hierarchyLevel")])
			// Test TASKS - END
*/

//			const listContext = await oListBinding.requestContexts()
//			aObjects = listContext.map(listContext => listContext.getObject())

			oListBinding.requestContexts().then(function (aContexts) {
				aContexts.forEach(function (oContext) {
					aObjects.push(oContext.getObject())
				})

				let oBPADeepTreeLogData = that.transformBpaArrayLogDataToTreeFormat(aObjects)
				console.log("oBPADeepTreeLogData : ", oBPADeepTreeLogData)
				let oBPALogNodesModel = new sap.ui.model.json.JSONModel();
				oBPALogNodesModel.setData({ nodeRoot: { children: oBPADeepTreeLogData } });
				that.getOwnerComponent().setModel(oBPALogNodesModel, "BPALogNodesModel");

			});


/*			var oList = oSrvModel.bindList("/WorkflowGenContextNormDB");
			var that = this;
			oList.requestContexts(0, 200).then(function (aContexts) {
				aContexts.forEach(function (oContext) {

					aObjects.push(oContext.getObject())
					// As we have fetched the data already, we can access "Note" through getProperty
			//        var sNote = oContext.getProperty("Note"); 
			//		if (!sNote) {
			//			oContext.setProperty("Note", "No notes");
			//		}

				})
				let oBPADeepTreeLogData = that.transformBpaArrayLogDataToTreeFormat(aObjects)
//				console.log("oBPADeepTreeLogData : ", oBPADeepTreeLogData)

				let oBPALogNodesModel = new sap.ui.model.json.JSONModel();
				oBPALogNodesModel.setData({ nodeRoot: { children: oBPADeepTreeLogData } });
				that.getOwnerComponent().setModel(oBPALogNodesModel, "BPALogNodesModel");
	
			});  */
		

//******************************************************
// OLD NOT USED:
/*			const oList = oSrvModel.bindList("/WorkflowGenContextNormDB", oContext, [
				new Sorter("name")
			], [
				new Filter("workflow_id", FilterOperator.EQ, sWorkflowId)
			], {
				$select : ["name","value"]
			});   */

/*			var element = this.getView().byId("idTreeTableToUse")
			console.log("element: ", element)

			element.bindElement({
				path: "/WorkflowGenContextNormDB('" + sWorkflowId + "')",
				model: "BPALogNodesModel"
			}); */



		},

		transformBpaArrayLogDataToTreeFormat: function (nodesIn) {
			var nodes = [];		//'deep' object structure
			var nodeMap = {};	//'map', each node is an attribute

			if (nodesIn) {
				var nodeOut;
				var parentId;

				for (var i = 0; i < nodesIn.length; i++) {
					var nodeIn = nodesIn[i];
					nodeOut = {
						ID: nodeIn.ID,
//						workflow_id: nodeIn.workflow_id,
						parent: nodeIn.parent,
						hierarchyLevel: nodeIn.hierarchyLevel,
						entryType: nodeIn.entryType,
						name: nodeIn.name,
						value: nodeIn.value,
						children: []
					};

					parentId = nodeIn.parent; // TODO:
					if (parentId && parentId.length > 0) {

						//we have a parent, add the node there
						//NB because object references are used, changing the node
						//in the nodeMap changes it in the nodes array too
						//(we rely on parents always appearing before their children)
						var parent = nodeMap[nodeIn.parent];	// TODO:

						if (parent) {
//							console.log("parent exists: ", parent)
//							console.log("  adding nodeOut to parent: ", nodeOut)
							parent.children.push(nodeOut);
						}
					} else {
						//there is no parent, must be top level
						nodes.push(nodeOut);
//						console.log(" no Parent - must be top level: ", nodeOut)
//						console.log(" no Parent - must be top level: nodes: ", nodes)
					}
					//add the node to the node map, which is a simple 1-level list of all nodes
					nodeMap[nodeOut.ID] = nodeOut; // TODO:

//					console.log("nodeIn: ", nodeIn)
//					console.log("nodeOut: ", nodeOut)

//					console.log("for iteration i: " + i + " - nodeMap: ", nodeMap)

				}
				console.log("  nodeMap: ", nodeMap)
				console.log("  nodes: ", nodes)

			}
			return nodes;
		},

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
						ParentNodeID: nodeIn.ParentNodeID,
						children: []
					};

					parentId = nodeIn.ParentNodeID; // TODO:
					if (parentId && parentId.length > 0) {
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
		}


    });
});


// ********** OLD FILTERING CODE *******************


// ************ BEGIN - OVERALL EXPERIMENT MODIFYING VIEW MODEL INSTEAD of CAP virtual model ******* 
/*			var oTaskTableModel = this.oTable.getModel("srvModel")	
			console.log("otaskTableModel: ", oTaskTableModel)

			// This works - BUT ONLY READ
			var oNote = oTaskTableModel.bindProperty("/TaskHeaderNormDB(id='07b1a818-5335-11ef-a982-eeee0a9f73eb')/status");
			oNote.requestValue().then(function (sValue) {
				// Note: We cannot use setValue as oNote is an absolute property binding
				console.log(" sValue: ", sValue)
			});

			// TRY THIS: - WRITE WORKS but only for single property - but writes back to entity and updates DB
			var oContextBinding = oTaskTableModel.bindContext("/TaskHeaderNormDB(id='07b1a818-5335-11ef-a982-eeee0a9f73eb')");
			oContextBinding.requestObject("status").then(function (sNote) {
//				if (!sNote) {
					oContextBinding.getBoundContext().setProperty("status", "No notes");
// TODO: is this necessary??? :	this.oTable.refresh()					
//				}
			});

			var oList = oTaskTableModel.bindList("/TaskHeaderNormDB")
			oList.requestContexts(1,3).then(function (aContexts) {
				aContexts.forEach(function (oContext) {
					var sTaskResult = oContext.getProperty("taskResult")
					console.log("sTaskResult: ", sTaskResult)
					oContext.setProperty("taskResult",5)
				})
			})
*/
/*			oList.requestContexts(10, 20).then(function (aContexts) {
				aContexts.forEach(function (oContext) {
					// As we have fetched the data already, we can access "Note" through getProperty
					var sNote = oContext.getProperty("Note"); 
					if (!sNote) {
						oContext.setProperty("Note", "No notes");
					}
				});
			});	 */


// ************ END - OVERALL EXPERIMENT MODIFYING VIEW MODEL INSTEAD of CAP virtual model ******* 


// *******************

//			var sQuery = "READY"
//			if (sQuery) {
//				aNewFilter.push(new Filter("status", FilterOperator.Contains, sQuery))
////				const filters = [new Filter("workflow_id", FilterOperator.Contains, sWorkflowId)];
////				var oListBinding = oSrvModel.bindList("/WorkflowGenContextNormDB").filter(filters).sort([new Sorter("hierarchyLevel")])			}
//			}
			// filter binding
////			var oList = this.getView().byId("<Table ID>");
////			var oBinding = oList.getBinding("items");
////			oBinding.filter(aFilter);

////				const filters = [new Filter("workflow_id", FilterOperator.Contains, sWorkflowId)];
////				var oListBinding = oSrvModel.bindList("/WorkflowGenContextNormDB").filter(filters).sort([new Sorter("hierarchyLevel")])			}






