### Global Approval Engine - BPA Log Component project information
Author ZDVR (David Kargo), period: 2024-2025 (see git for details)

Objective:
The purpose of this development is to have a custom developed technical extraction component on BTP that transfers standard SAP BPA log data into SAP HANA DB on BTP.

The objective is two-fold: 
•	To store all SAP BPA logs for more than 6 months, in a DB controlled by Novo Nordisk
•	To create the foundation for reporting on SAP BPA workflow logs, to be combined with SAP ERP data for operational and analytical reporting.

Scope:
The scope of this document is the development of the CAP service “bpamon-cap”, that is created in the DEV_CF_LOGISTICS subaccount and provides the HANA DB table structures, and the runtime extraction of SAP BPA log data into these tables.
The scope in this version includes documentation of delta load improvements and “normalization” of the BPA Log data, including Task comments determination.

TDS documentation 
"4215 v6.0 TDS SAP Approval Engine - CAP log component"
Which is located in K1P (Solution Manager) in the Solution Documentation area at the following path:
Novo Nordisk Template Project -> BTP Applications -> CAP Applications
The TDS documentation 

ADO Git repo: 
GAE_BPALogComponent
https://dev.azure.com/novonordiskit/Jupiter/_git/GAE_BPALogComponent


### Below is the original generated Readme info

# Getting Started

Welcome to your new project.

It contains these folders and files, following our recommended project layout:

File or Folder | Purpose
---------|----------
`app/` | content for UI frontends goes here
`db/` | your domain models and data go here
`srv/` | your service models and code go here
`package.json` | project metadata and configuration
`readme.md` | this getting started guide


## Next Steps

- Open a new terminal and run `cds watch`
- (in VS Code simply choose _**Terminal** > Run Task > cds watch_)
- Start adding content, for example, a [db/schema.cds](db/schema.cds).


## Learn More

Learn more at https://cap.cloud.sap/docs/get-started/.
