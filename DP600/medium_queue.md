## spark_notebooks (6) — Spark notebooks for distributed transformation — https://learn.microsoft.com/en-us/fabric/data-engineering/how-to-use-notebook
### q_afefe2eb54e9c4d557efcab42336a1ee | key=B | prepare_data
STEM: You have a Fabric tenant that contains JSON files in OneLake. The files have one billion items.You plan to perform time series analysis of the items.You need to transform the data, visualize the data to find insights, perform anomaly detection, and share the insights with other business users. The solution must meet the following requirements:# Use parallel processing.# Minimize the duplication of data.# Minimize how long it takes to load the data.What should you use to transform and visualize the data?
OPTS: A) a Microsoft Power B1 report that uses core visuals || B) the PySpark library in a Fabric notebook || C) the pandas library in a Fabric notebook
EXPL: Requirements:Parallel processing # PySpark runs distributed across Spark clusters.Minimize duplication of data # OneLake shortcut + Spark queries avoid unnecessary copies.Time series analysis, anomaly detection, visualization # can be done in PySpark within Fabric Notebooks.pandas (C) is single-threaded and not efficient for billions of items.Power BI visuals (A) are good for visualization but not for transformation or large-scale anomaly detection.Correct: B.Reference: Use PySpark in Fabric notebooks

### q_2c89508ef6ab7b29719f8a2efbe92c11 | key=D | prepare_data
STEM: You are analyzing the data in a Fabric notebook.You have a Spark DataFrame assigned to a variable named df.You need to use the Chart view in the notebook to explore the data manually.Which function should you run to make the data available in the Chart view?
OPTS: A) displayMTML || B) show || C) write || D) display
EXPL: The display function is the correct choice to make the data available in the Chart view within a Fabric notebook. This function is used to visualize Spark DataFrames in various formats including charts and graphs directly within the notebook environment. References = Further explanation of the display function can be found in the official documentation on Azure Synapse Analytics notebooks.

### q_83455bd9dc62431c9f2f6ba26717baba | key=B | prepare_data
STEM: You have a Fabric tenant that contains a new semantic model in OneLake.You use a Fabric notebook to read the data into a Spark DataFrame.You need to evaluate the data to calculate the min, max, mean, and standard deviation values for all the string and numeric columns.Solution: You use the following PySpark expression:df.explain()Does this meet the goal?
OPTS: A) Yes || B) No
EXPL: The df.explain() method does not meet the goal of evaluating data to calculate statistical functions. It is used to display the physical plan that Spark will execute. References = The correct usage of the explain() function can be found in the PySpark documentation.

### q_0677022962112073688d236026868d11 | key=A | prepare_data
STEM: You have a Fabric tenant that contains a new semantic model in OneLake.You use a Fabric notebook to read the data into a Spark DataFrame.You need to evaluate the data to calculate the min, max, mean, and standard deviation values for all the string and numeric columns.Solution: You use the following PySpark expression:df .sumary ()Does this meet the goal?
OPTS: A) Yes || B) No
EXPL: Yes, the df.summary() method does meet the goal. This method is used to compute specified statistics for numeric and string columns. By default, it provides statistics such as count, mean, stddev, min, and max.References = The PySpark API documentation details the summary() function and the statistics it provides.

### q_86ab0902d9dc93d8a3634e1213d2d146 | key=B | prepare_data
STEM: You have a Fabric tenant that contains a new semantic model in OneLake.You use a Fabric notebook to read the data into a Spark DataFrame.You need to evaluate the data to calculate the min, max, mean, and standard deviation values for all the string and numeric columns.Solution: You use the following PySpark expression:df.show()Does this meet the goal?
OPTS: A) Yes || B) No
EXPL: The df.show() method also does not meet the goal. It is used to show the contents of the DataFrame, not to compute statistical functions. References = The usage of the show() function is documented in the PySpark API documentation.

### q_838717eee5bef92a223abf6f5dbff572 | key=C,D | prepare_data
STEM: You have a Fabric tenant that contains a machine learning model registered in a Fabric workspace. You need to use the model to generate predictions by using the predict function in a fabric notebook. Which two languages can you use to perform model scoring? Each correct answer presents a complete solution. NOTE:Each correct answer is worth one point.
OPTS: A) T-SQL || B) DAX EC. || C) Spark SQL || D) PySpark
EXPL: The two languages you can use to perform model scoring in a Fabric notebook using the predict function are Spark SQL (option C) and PySpark (option D). These are both part of the Apache Spark ecosystem and are supported for machine learning tasks in a Fabric environment. References = You can find more information about model scoring and supported languages in the context of Fabric notebooks in the official documentation on Azure Synapse Analytics.

## xmla_endpoint (5) — XMLA endpoint — https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-connect-tools
### q_ad540d16ae6b708b1769b3b9f9ee09c5 | key=D | maintain_solutions
STEM: You have a Fabric workspace named Workspace1 that is assigned to a newly created Fabric capacity named Capacity1.You create a semantic model named Model1 and deploy Model1 to Workspace1.You need to publish changes to Model1 directly from Tabular Editor.What should you do?
OPTS: A) For Workspace1, enable Git integration. || B) For Workspace1, create a managed private endpoint. || C) For Model1, enable external sharing. || D) For Capacity1, set XMLA Endpoint to Read Write.
EXPL: In Microsoft Fabric, semantic models (formerly datasets) can be managed using external tools like Tabular Editor. To push or publish changes directly to a Fabric workspace from Tabular Editor, the workspace must support XMLA endpoint connectivity with read-write access.Explanation of Each OptionA). For Workspace1, enable Git integration.Git integration allows source control and versioning of items in a Fabric workspace. It is intended for lifecycle management of artifacts and does not provide the connectivity required for Tabular Editor to publish semantic model changes.B). For Workspace1, create a managed private endpoint.A managed private endpoint provides secure connectivity between Fabri

### q_2f98604b8bb4fc1e0264c30ba763e936 | key=B | maintain_solutions
STEM: You have a Fabric tenant that contains a semantic model. The model contains 15 tables.You need to programmatically change each column that ends in the word Key to meet the following requirements:* Hide the column.* Set Nullable to False.* Set Summarize By to None* Set Available in MDX to False.* Mark the column as a key column.What should you use?
OPTS: A) Microsoft Power Bl Desktop || B) Tabular Editor || C) ALM Toolkit || D) DAX Studio
EXPL: Tabular Editor is an advanced tool for editing Tabular models outside of Power BI Desktop that allows you to script out changes and apply them across multiple columns or tables. To accomplish the task programmatically, you would:Open the model in Tabular Editor.Create an Advanced Script using C# to iterate over all tables and their respective columns.Within the script, check if the column name ends with ' Key ' .For columns that meet the condition, set the properties accordingly: IsHidden = true, IsNullable = false, SummarizeBy = None, IsAvailableInMDX = false.Additionally, mark the column as a key column.Save the changes and deploy them back to the Fabric tenant.References: The ability to b

### q_7f783959eee2f5ee589cb1506c06b6ae | key=B | maintain_solutions
STEM: You have a Microsoft Power B1 Premium Per User (PPU) workspace that contains a semantic model.You have an Azure App Service app named App1 that modifies row-level security (RLS) for the model by using the XMLA endpoint. App1 requires users to sign in by using their Microsoft Entra credentials to access the XMLA endpoint. You need to configure App1 to use a service account to access the model. What should you do first?
OPTS: A) Add a managed identity to the workspace. || B) Add a managed identity to App1. || C) Upgrade the workspace to Premium capacity. || D) Modify the XMLA Endpoint setting.
EXPL: Power BI Premium Per User (PPU) already supports XMLA read/write. You don't need to upgrade to Premium capacity.The workspace itself does not get a managed identity; rather, App1 (Azure App Service) can be configured with a managed identity.Once App1 has a managed identity, you grant it access to the Power BI model in the workspace via XMLA endpoint.Modifying the XMLA endpoint setting is not sufficient; authentication must come from the service (App1)..Reference: Service principals and managed identities for Power BI XMLA

### q_065fb8c27ae5f9d25355dff9f139f7d8 | key=B,E | maintain_solutions
STEM: You have a Fabric tenant that contains a semantic model named Modell. Model! contains a fact table with millions of rows of shipment data.You need to enable partitioning to improve the query performance and manageability of Modell. Which two tools can you use to achieve the goal? Each correct answer presents a complete solution. NOTE: Each correct answer is worth one point.
OPTS: A) DAX Studio || B) Tabular Editor || C) the Microsoft Power Bl service || D) Microsoft Power Bl Desktop || E) Microsoft SQL Server Management Studio (SSMS)
EXPL: 

### q_54e403d735ab5bc080e5b0c023da922b | key=B | maintain_solutions
STEM: You have a Fabric tenant that contains a workspace named Workspace1. Workspace1 uses Pro license mode and contains a semantic model named Model1. You need to ensure that Modell supports XMLA connections.Which setting should you modify?
OPTS: A) Enable Cache for Shortcuts || B) License mode || C) Enforce strict access control for all data connection types || D) Users can edit data models in the Power B1 service
EXPL: XMLA endpoint connectivity (read/write) requires the workspace to be in Fabric (Premium) capacity.A Pro workspace does not support XMLA connections.Therefore, to enable XMLA for Model1, you must change the License mode from Pro to Premium/Fabric.Reference: XMLA endpoints in Power BI/Fabric

## pipelines_copy_activity (4) — Pipelines orchestrate movement — https://learn.microsoft.com/en-us/fabric/data-factory/pipelines-overview
### q_d1d95bdb00a8edb5c20f07748e50b170 | key=C | prepare_data
STEM: You need to refresh the Orders table of the Online Sales department. The solution must meet the semantic model requirements. What should you include in the solution?
OPTS: A) an Azure Data Factory pipeline that executes a dataflow to retrieve the minimum value of the OrderlD column in the destination lakehouse || B) an Azure Data Factory pipeline that executes a Stored procedure activity to retrieve the maximum value of the OrderlD column in the destination lakehouse || C) an Azure Data Factory pipeline that executes a dataflow to retrieve the maximum value of the OrderlD column in the destination lakehouse || D) an Azure Data Factory pipeline that executes a Stored procedure activity to retrieve the minimum value of the OrderiD column m thedestination lakehouse
EXPL: Requirement: "The number of rows added to the Orders table during refreshes must be minimized." The Orders table has a sequential OrderID.To minimize refresh size, you must only import new rows, not the entire table.This requires retrieving the maximum OrderID currently loaded, then only loading rows with a greater OrderID.So, the correct solution is to use a pipeline (ADF) with a dataflow to retrieve the maximum OrderID.The answer: C. an Azure Data Factory pipeline that executes a dataflow to retrieve the maximum value of the OrderID column in the destination lakehouse

### q_15f534c51e7edf52d8bb1d26cd686bba | key=A | prepare_data
STEM: You need to ensure the data loading activities in the AnalyticsPOC workspace are executed in the appropriate sequence. The solution must meet the technical requirements.What should you do?
OPTS: A) Create a pipeline that has dependencies between activities and schedule the pipeline. || B) Create and schedule a Spark job definition. || C) Create a dataflow that has multiple steps and schedule the dataflow. || D) Create and schedule a Spark notebook.
EXPL: To meet the technical requirement that data loading activities must ensure the raw and cleansed data is updated completely before populating the dimensional model, you would need a mechanism that allows for ordered execution. A pipeline in Microsoft Fabric with dependencies set between activities can ensure that activities are executed in a specific sequence. Once set up, the pipeline can be scheduled to run at the required intervals (hourly or daily depending on the data source).

### q_ded5c9a81bc0d425e6e159d6aa7fbe2f | key=C | prepare_data
STEM: You have a Fabric tenant that contains a data pipeline.You need to ensure that the pipeline runs every four hours on Mondays and Fridays.To what should you set Repeat for the schedule?
OPTS: A) Daily || B) By the minute || C) Weekly || D) Hourly
EXPL: You should set Repeat for the schedule to Weekly (C). This allows you to specify the pipeline to run on specific days of the week, in this case, every four hours on Mondays and Fridays. References = Scheduling options for data pipelines are available in the Azure Data Factory documentation, which includes details on configuring recurring triggers.

### q_d4a2ec35cfc1140611383d92b9a53a2d | key=A | prepare_data
STEM: You have a Fabric tenantYou plan to create a data pipeline named Pipeline1. Pipeline1 will include two activities that will execute in sequence. You need to ensure that a failure of the first activity will NOT block the second activity. Which conditional path should you configure between the first activity and the second activity?
OPTS: A) Upon Completion || B) Upon Success || C) Upon Skip || D) Upon Failure
EXPL: Upon Success: downstream runs only if the first activity succeeds.Upon Failure: downstream runs only if the first activity fails.Upon Skip: downstream runs if the activity was skipped.Upon Completion: downstream runs regardless of whether the first activity succeeded or failed.Since we want the second activity to run even if the first fails, the correct answer is Upon Completion.Reference: Pipeline activity dependencies in Fabric Data Factory

## rls_cls_ols (4) — Row, column, object, and file-level security — https://learn.microsoft.com/en-us/fabric/security/service-admin-row-level-security
### q_0247c2baa99e4d54972129374489cb62 | key=A,D | maintain_solutions
STEM: You have a Fabric warehouse named Warehousel that contains a table named Table! Tablel contains customer data.You need to implement row-level security (RLS) for Tablel. The solution must ensure that users can see only their respective data.Which two objects should you create? Each correct answer presents part of the solution.NOTE: Each correct selection is worth one point.
OPTS: A) SECURITY POLICY || B) STORED PROCEDURE || C) DATABASE ROLE || D) FUNCTION || E) CONSTRAINT
EXPL: To implement row-level security (RLS) in a Fabric Warehouse (like in Azure Synapse or SQL Server):You must define a predicate function (usually an inline table-valued function) that filters rows for each user # Function.Then you bind that function to the table using a Security Policy # Security Policy.A Database Role is used for group-based access control but not specifically for implementing RLS.Stored procedures and constraints are not used for RLS.nd DReference: Row-Level Security (RLS) in Synapse/Fabric SQL

### q_9b9961ad040c48a060149afdb99cf1d0 | key=B | maintain_solutions
STEM: Note: This section contains one or more sets of questions with the same scenario and problem. Each question presents a unique solution to the problem. You must determine whether the solution meets the stated goals.More than one solution in the set might solve the problem. It is also possible that none of the solutions in the set solve the problem.After you answer a question in this section, you will NOT be able to return. As a result, these questions do not appear on the Review Screen.Your network contains an on-premises Active Directory Domain Services (AD DS) domain named contoso.com that syncs with a Microsoft Entra tenant by using Microsoft Entra Connect.You have a Fabric tenant that contains a semantic model.You enable dynamic row-level security (RLS) for the model and deploy the model to the Fabric service.You query a measure that includes the username () function, and the query returns a blank result.You need to ensure that the measure returns the user principal name (UPN) of a user.Solution: You create a role in the model.Does this meet the goal?
OPTS: A) Yes || B) No
EXPL: The issue is that USERNAME() is returning blank in Fabric because it needs the user principal name (UPN) from Microsoft Entra ID.Simply creating a role in the model does not fix the problem of the identity not being surfaced.To solve this, you need to ensure that the Entra UPN is synced correctly (via Entra Connect attribute mappings) and use the right function (USERPRINCIPALNAME() in modern models).Therefore, just creating a role does not meet the goal.

### q_3c197e8a09fe23b698dae7e70ca2e9f8 | key=C | maintain_solutions
STEM: You have a semantic model named Model 1. Model 1 contains five tables that all use Import mode. Model1 contains a dynamic row-level security (RLS) role named HR. The HR role filters employee data so that HR managers only see the data of the department to which they are assigned.You publish Model1 to a Fabric tenant and configure RLS role membership. You share the model and related reports to users.An HR manager reports that the data they see in a report is incomplete.What should you do to validate the data seen by the HR Manager?
OPTS: A) Ask the HR manager to open the report in Microsoft Power Bl Desktop. || B) Select Test as role to view the data as the HR role. || C) Select Test as role to view the report as the HR manager, || D) Filter the data in the report to match the intended logic of the filter for the HR department.
EXPL: To validate the data seen by the HR manager, you should use the ' Test as role ' feature in Power BI service.This allows you to see the data exactly as it would appear for the HR role, considering the dynamic RLS setup. Here is how you would proceed:Navigate to the Power BI service and locate Model1.Access the dataset settings for Model1.Find the security/RLS settings where you configured the roles.Use the ' Test as role ' feature to simulate the report viewing experience as the HR role.Review the data and the filters applied to ensure that the RLS is functioning correctly.If discrepancies are found, adjust the RLS expressions or the role membership as needed.References: The ' Test as role '

### q_e6c1bc7b51baa3eb49395ec5e03b70a7 | key=B | maintain_solutions
STEM: Note: This section contains one or more sets of questions with the same scenario and problem. Each question presents a unique solution to the problem. You must determine whether the solution meets the stated goals.More than one solution in the set might solve the problem. It is also possible that none of the solutions in the set solve the problem.After you answer a question in this section, you will NOT be able to return. As a result, these questions do not appear on the Review Screen.Your network contains an on-premises Active Directory Domain Services (AD DS) domain named contoso.com that syncs with a Microsoft Entra tenant by using Microsoft Entra Connect.You have a Fabric tenant that contains a semantic model.You enable dynamic row-level security (RLS) for the model and deploy the model to the Fabric service.You query a measure that includes the username () function, and the query returns a blank result.You need to ensure that the measure returns the user principal name (UPN) of a user.Solution: You update the measure to use the USEROBJECT () function.Does this meet the goal?
OPTS: A) Yes || B) No
EXPL: There is no USEROBJECT() function in DAX. The correct functions available are USERNAME() and USERPRINCIPALNAME().USERPRINCIPALNAME() is the one that returns the UPN directly.Since the solution refers to a non-existent function (USEROBJECT()), it cannot solve the problem.Correct approach: Update the measure to use USERPRINCIPALNAME(), not USEROBJECT().

## vorder_optimize_vacuum (3) — Delta maintenance: V-Order, OPTIMIZE, VACUUM — https://learn.microsoft.com/en-us/fabric/data-engineering/delta-optimization-and-v-order
### q_361135c3ba1aeb0b06c9a357dfc4fc43 | key=B | prepare_data
STEM: You have a Fabric tenant tha1 contains a takehouse named Lakehouse1. Lakehouse1 contains a Delta table named Customer.When you query Customer, you discover that the query is slow to execute. You suspect that maintenance was NOT performed on the table.You need to identify whether maintenance tasks were performed on Customer.Solution: You run the following Spark SQL statement:REFRESH TABLE customerDoes this meet the goal?
OPTS: A) Yes || B) No
EXPL: No, the REFRESH TABLE statement does not provide information on whether maintenance tasks were performed. It only updates the metadata of a table to reflect any changes on the data files. References = The use and effects of the REFRESH TABLE command are explained in the Spark SQL documentation.

### q_9f305a4011365577f129da38389b0b2a | key=B | prepare_data
STEM: Note: This question is part of a series of questions that present the same scenario. Each question in the series contains a unique solution that might meet the stated goals. Some question sets might have more than one correct solution, while others might not have a correct solution.After you answer a question in this section, you will NOT be able to return to it. As a result, these questions will not appear in the review screen.You have a Fabric tenant that contains a lakehouse named Lakehousel. Lakehousel contains a Delta table named Customer.When you query Customer, you discover that the query is slow to execute. You suspect that maintenance was NOT performed on the table.You need to identify whether maintenance tasks were performed on Customer.Solution: You run the following Spark SQL statement:DESCRIBE DETAIL customerDoes this meet the goal?
OPTS: A) Yes || B) No
EXPL: The command:DESCRIBE DETAIL CustomerReturns metadata about the Delta table, such as format, schema, partitioning, size, number of files, and creation/modification timestamps.However, it does not provide information about whether maintenance tasks (such as OPTIMIZE, VACUUM, or Z-Ordering) were performed on the table.To check maintenance history, you would typically use:DESCRIBE HISTORY Customerwhich shows operations executed on the table (e.g., OPTIMIZE, VACUUM, MERGE).Since DESCRIBE DETAIL does not satisfy the requirement, the solution does not meet the goal.Reference:DESCRIBE DETAIL in Delta LakeDESCRIBE HISTORY in Delta Lake

### q_47928764c276319ab01f8286b205d974 | key=B | prepare_data
STEM: You have a Fabric tenant tha1 contains a takehouse named Lakehouse1. Lakehouse1 contains a Delta table named Customer.When you query Customer, you discover that the query is slow to execute. You suspect that maintenance was NOT performed on the table.You need to identify whether maintenance tasks were performed on Customer.Solution: You run the following Spark SQL statement:EXPLAIN TABLE customerDoes this meet the goal?
OPTS: A) Yes || B) No
EXPL: No, the EXPLAIN TABLE statement does not identify whether maintenance tasks were performed on a table.It shows the execution plan for a query. References = The usage and output of the EXPLAIN command can be found in the Spark SQL documentation.

## large_semantic_model (3) — Large semantic model storage format and incremental refresh — https://learn.microsoft.com/en-us/power-bi/enterprise/service-premium-large-models
### q_2a8cb8349917ba3b893b5a64ecca0e7e | key=C | semantic_models
STEM: You have a Fabric tenant that uses a Microsoft tower Bl Premium capacity. You need to enable scale-out for a semantic model. What should you do first?
OPTS: A) At the semantic model level, set Large dataset storage format to Off. || B) At the tenant level, set Create and use Metrics to Enabled. || C) At the semantic model level, set Large dataset storage format to On. || D) At the tenant level, set Data Activator to Enabled.
EXPL: To enable scale-out for a semantic model, you should first set Large dataset storage format to On (C) at the semantic model level. This configuration is necessary to handle larger datasets effectively in a scaled-out environment. References = Guidance on configuring large dataset storage formats for scale-out is available in the Power BI documentation.

### q_6e0ee6079c0269ae70c219d327d12aea | key=D | semantic_models
STEM: You have a Fabric tenant that contains 30 CSV files in OneLake. The files are updated daily.You create a Microsoft Power Bl semantic model named Modell that uses the CSV files as a data source. You configure incremental refresh for Model 1 and publish the model to a Premium capacity in the Fabric tenant.When you initiate a refresh of Model1, the refresh fails after running out of resources.What is a possible cause of the failure?
OPTS: A) Query folding is occurring. || B) Only refresh complete days is selected. || C) XMLA Endpoint is set to Read Only. || D) Query folding is NOT occurring. || E) The data type of the column used to partition the data has changed.
EXPL: A possible cause for the failure is that query folding is NOT occurring (D). Query folding helps optimize refresh by pushing down the query logic to the source system, reducing the amount of data processed and transferred, hence conserving resources. References = The Power BI documentation on incremental refresh and query folding provides detailed information on this topic.

### q_c332becf60a5f4679a57df4a906adb82 | key=D | semantic_models
STEM: You have a Fabric semantic model named Model1 that contains a table named Sales. You need to enable incremental refresh for the Sales table. What should you do first?
OPTS: A) Automate the data preparation by using Dataflow Gen2. || B) From Settings, set Large semantic model storage format to On. || C) Move Modell to a Premium Per User (PPU) workspace. || D) Create parameters in Power Query.
EXPL: 

## dataflows_gen2 (3) — Dataflows Gen2 and Power Query Online — https://learn.microsoft.com/en-us/fabric/data-factory/dataflows-gen2-overview
### q_4bcbcfbe08d2284e95e04ab0e9c8f05e | key=A | prepare_data
STEM: You have a Fabric workspace named Workspace1 that contains a lakehouse named Lakehouse1.In Workspace1. you create a data pipeline named Pipeline1.You have CSV files stored in an Azure Storage account.You need to add an activity to Pipeline1 that will copy data from the CSV files to Lakehouse1. The activity must support Power Query M formula language expressions.Which type of activity should you add?
OPTS: A) Dataflow || B) Notebook || C) Copy data || D) Script
EXPL: The requirement is to copy data from CSV files in Azure Storage into a Fabric Lakehouse, and it must support Power Query M formula language.Dataflow activity in Fabric pipelines allows you to use Power Query Online, which is based on the M formula language.Notebook uses Spark (Python, PySpark, Scala, SQL), not M.Copy data activity moves data but does not support Power Query M transformations.Script is for T-SQL or stored procedure execution, not M.Therefore, the correct activity is Dataflow.Reference: Dataflows in Microsoft Fabric

### q_0aeab883fecc9d19873ddb4dd8ba1a69 | key=D | prepare_data
STEM: You have a Fabric tenant that contains a warehouse.You use a dataflow to load a new dataset from OneLake to the warehouse.You need to add a Power Query step to identify the maximum values for the numeric columns.Which function should you include in the step?
OPTS: A) Table. MaxN || B) Table.Max || C) Table.Range || D) Table.Profile
EXPL: The Table.Max function should be used in a Power Query step to identify the maximum values for the numeric columns. This function is designed to calculate the maximum value across each column in a table, which suits the requirement of finding maximum values for numeric columns. References = For detailed information on Power Query functions, including Table.Max, please refer to Power Query M function reference.

### q_3ddb8fbe848f26b5bd9c709d2994d1fd | key=B | prepare_data
STEM: You have an Azure SQL database named DB1 and a Fabric workspace named Workspace1. Workspace 1 contains a lakehouse named LH1 and a Dataflow Gen2 named Dataflow1. Dataflow1 includes a query named Query1 that loads data from DB1. applies transformations to the data, and then filters the data.You discover that Query1 loads all the data before applying the transformations.You need to ensure that Query1 uses query folding.What should you do?
OPTS: A) Replace DB1 with a Microsoft SQL Server database. || B) Move the filter steps before the transformation steps in Query1. || C) Enable incremental refresh for Query1. || D) Remove unused columns from Query1.
EXPL: 

## calculation_groups (3) — Calculation groups and field parameters — https://learn.microsoft.com/en-us/power-bi/transform-model/calculation-groups
### q_5c4f4fb03c7412c4bc12398796523cd8 | key=A | semantic_models
STEM: You have a Microsoft Power BI semantic model that contains a measure named TotalSalesAmount.TotalSalesAmount returns a sales revenue amount that is translated into a selected currency.You need to ensure that the value returned by TotalSalesAmount is formatted to use the correct currency symbol.What should you include in the solution?
OPTS: A) A dynamic format string || B) The WINDOW DAX function || C) A linguistic schema || D) A field parameter
EXPL: Scenario:Semantic model contains a measure: TotalSalesAmount.This measure returns sales revenue translated into a selected currency.Requirement: Format the result using the correct currency symbol dynamically.Analysis:Dynamic format string in DAX is specifically designed for applying formats (like currency symbols) dynamically based on slicers or calculation context.WINDOW function # used for windowing calculations, not formatting.Linguistic schema # used for Q & A natural language, not for formatting.Field parameter # used to swap fields/measures dynamically, not for formatting.A). A dynamic format string

### q_8ce013232753c47ab0d3e1a0fff76537 | key=C | semantic_models
STEM: You have a Microsoft Power Bl semantic model that contains a single table named Orders. Orders contains the following columns:* Product Name* Order Date* QuantityYou have a Power Bl report that contains a page named Inventory. Inventory contains a slicer for the Product Name column and a clustered column chart that shows Quantity by Order Date.You need to ensure that users can select whether to display Quantity by Product Name or Quantity by Order Date in the chart. The solution must minimize development effort.What should you create?
OPTS: A) a dynamic format string || B) a calculation group || C) a field parameter || D) a measure
EXPL: 

### q_72be8ba00e9fbe5b920f1fd65f99ed0e | key=B | semantic_models
STEM: You are designing a Fabric semantic model named Model! for a financial analytics workspace. Modell includes a DAX measure named Measure1 that returns total sales.You have a table named Currency that contains a column named Format. The Format column defines currency formatting strings for each record as follows: $8,880.00, ta,880.00, or yv.sve.ee.You have a report that uses the Currency column to identify which symbol and format string to display. In the report Measure1 must appear with two decimal places and the appropriate currency symbol based on the selected value in the Currency column.You create the following DAX formula.FORMAT = SELECTEDVALUE( ' Currency ' [Format])You need to ensure that Measure1 appears correctly in visuals. The solution must minimize logic duplication.What should you do?
OPTS: A) For Modell, set the format type of Measure1 to Currency. || B) Create a dynamic format string for Measure1 that references the FORMAT measure. || C) Copy the DAX expression from the Format column and profile the expression into the format string expression of Measure. || D) For Modell, set the data category of Measure to Country/Region.
EXPL: 

## semantic_model_performance (3) — Semantic model and DAX performance — https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-performance-analyzer
### q_9ad46684538a0b2cbd4bc55a064fc699 | key=A,C | semantic_models
STEM: You have a Fabric workspace that contains a DirectQuery semantic model. The model queries a data source that has 500 million rows.You have a Microsoft Power Bl report named Report1 that uses the model. Report! contains visuals on multiple pages.You need to reduce the query execution time for the visuals on all the pages.What are two features that you can use? Each correct answer presents a complete solution.NOTE: Each correct answer is worth one point.
OPTS: A) user-defined aggregations || B) automatic aggregation || C) query caching || D) OneLake integration
EXPL: User-defined aggregations (A) and query caching (C) are two features that can help reduce query execution time. User-defined aggregations allow precalculation of large datasets, and query caching stores the results of queries temporarily to speed up future queries. References = Microsoft Power BI documentation on performance optimization offers in-depth knowledge on these features.

### q_88e3553df5d4a157f8bdfe2a98850211 | key=A,D | semantic_models
STEM: You have a Fabric tenant that contains a semantic model named Model1. Model1 uses Import mode. Model1 contains a table named Orders. Orders has 100 million rows and the following fields.You need to reduce the memory used by Model! and the time it takes to refresh the model. Which two actions should you perform? Each correct answer presents part of the solution. NOTE: Each correct answer is worth one point.
OPTS: A) Split OrderDateTime into separate date and time columns. || B) Replace TotalQuantity with a calculated column. || C) Convert Quantity into the Text data type. || D) Replace TotalSalesAmount with a measure.
EXPL: To reduce memory usage and refresh time, splitting the OrderDateTime into separate date and time columns (A) can help optimize the model because date/time data types can be more memory-intensive than separate date and time columns. Moreover, replacing TotalSalesAmount with a measure (D) instead of a calculated column ensures that the calculation is performed at query time, which can reduce the size of the model as the value is not stored but calculated on the fly. References = The best practices for optimizing Power BI models are detailed in the Power BI documentation, which recommends using measures for calculations that don ' t need to be stored and adjusting data types to improve performa

### q_a9ed3851e8f1afcf702915553a7e3dd9 | key=D | semantic_models
STEM: You have a Microsoft Power Bl semantic model.You need to identify any surrogate key columns in the model that have the Summarize By property set to a value other than to None. The solution must minimize effort.What should you use?
OPTS: A) DAX Formatter in DAX Studio || B) Model view in Microsoft Power Bl Desktop || C) Model explorer in Microsoft Power Bl Desktop || D) Best Practice Analyzer in Tabular Editor
EXPL: To identify surrogate key columns with the " Summarize By " property set to a value other than " None, " the Best Practice Analyzer in Tabular Editor is the most efficient tool. The Best Practice Analyzer can analyze the entire model and provide a report on all columns that do not meet a specified best practice, such as having the" Summarize By " property set correctly for surrogate key columns. Here ' s how you would proceed:Open your Power BI model in Tabular Editor.Go to the Advanced Scripting window.Write or use an existing script that checks the " Summarize By " property of each column.Execute the script to get a report on the surrogate key columns that do not have their " Summarize By 

## shortcuts (2) — Shortcuts are pointers, not copies — https://learn.microsoft.com/en-us/fabric/fundamentals/onelake-shortcuts
### q_1c359bd9007dab9dc32e76f391c6b0f9 | key=B | prepare_data
STEM: You have a Fabric tenant named Tenant! that contains a lakehouse named Lakehouse1.You need to add data to Lakehouse1 from a CSV file in an Azure Storage account outside of Fabric. The solution must minimize development effort.What should you use to add the data?
OPTS: A) a Dataflow Gen2 || B) a shortcut || C) a copy job || D) a pipeline
EXPL: Comprehensive Detailed ExplanationRequirementTenant: Fabric tenant Tenant1Data target: Lakehouse1Data source: CSV file in an Azure Storage account (outside of Fabric)Requirement: Minimize development effortStep 1: Understand optionsA). Dataflow Gen2Used for ETL (transformations, cleansing, ingestion).More effort because you need to build Power Query transformations.Not minimal effort for simply exposing a file.B). ShortcutFabric supports creating shortcuts to external data sources (OneLake, ADLS Gen2, Azure Blob, Dataverse, etc.).Shortcut directly exposes external files/tables inside the lakehouse without copying or moving data.This is the lowest-effort solution to access external CSV.C). Co

### q_7572ccaa13b24f5a146ed0e04bd90eaf | key=B,D | prepare_data
STEM: You have an Amazon Web Services (AWS) subscription that contains an Amazon Simple Storage Service (Amazon S3) bucket named bucketl.You have a Fabric tenant that contains a lakehouse named LH1.In LH1, you plan to create a OneLake shortcut to bucketl.You need to configure authentication for the connection.Which two values should you provide? Each correct answer presents part of the solution.NOTE: Each correct selection is worth one point.
OPTS: A) the shared access signature (SAS) token || B) the secret access key || C) the access ID || D) the access key ID || E) the certificate thumbprint
EXPL: When creating a OneLake shortcut to Amazon S3, authentication uses the standard AWS access key ID + secret access key pair.SAS token is for Azure Storage, not AWS.Certificate thumbprint is not used for S3.Access ID is incorrect naming; the correct term is access key ID.nd D.Reference: Create shortcuts to Amazon S3 in OneLake

## tenant_admin_settings (2) — Tenant admin settings — https://learn.microsoft.com/en-us/fabric/admin/tenant-settings-index
### q_353416a5d268b389c2caf20597dab928 | key=A,E | maintain_solutions
STEM: You need to recommend a solution to prepare the tenant for the PoC.Which two actions should you recommend performing from the Fabric Admin portal? Each correct answer presents part of the solution.NOTE: Each correct answer is worth one point.
OPTS: A) Enable the Users can try Microsoft Fabric paid features option for specific security groups. || B) Enable the Allow Azure Active Directory guest users to access Microsoft Fabric option for specific security groups. || C) Enable the Users can create Fabric items option and exclude specific security groups. || D) Enable the Users can try Microsoft Fabric paid features option for the entire organization. || E) Enable the Users can create Fabric items option for specific security groups.
EXPL: The PoC is planned to be completed using a Fabric trial capacity, which implies that users involved in the PoC should be able to try paid features. However, this should be limited to specific security groups involved in the PoC to prevent the entire organization from accessing these features before the trial is proven successful (A). The ability for users to create Fabric items should also be enabled for specific security groups to ensure that only the relevant team members participating in the PoC can create items in the Fabric environment (E).

### q_bbceb1c325394ba59230a25761c1bdd4 | key=A | maintain_solutions
STEM: You have a Fabric tenant that contains two workspaces named Workspace1 and Workspace2 and a user named User1.You need to ensure that User1 can perform the following tasks:Create a new domain.Create two subdomains named subdomain1 and subdomain2.Assign Workspace1 to subdomain1.Assign Workspace2 to subdomain2.The solution must follow the principle of least privilege.Which role should you assign to User1?
OPTS: A) Domain admin || B) Domain contributor || C) Workspace Admin || D) Fabric admin
EXPL: User1 must be able to:Create a new domain.Create two subdomains.Assign Workspace1 to subdomain1.Assign Workspace2 to subdomain2.Key Role Definitions in Fabric:Domain admin: Can manage domain settings, add/remove workspaces, manage contributors.Domain contributor: Can contribute to an existing domain but cannot create a domain.Workspace admin: Only controls permissions/settings inside a workspace, not domains.Fabric admin: Tenant-wide admin, broader than required.Requirement: Follow least privilege.To create a new domain # Requires Domain admin.To assign workspaces to subdomains # Domain admin rights are sufficient.Fabric admin is excessive and breaks least privilege.

## git_version_control (2) — Git integration and .pbip — https://learn.microsoft.com/en-us/fabric/cicd/git-integration/intro
### q_7a1d5f4e6216c098fce4b1bcf758f783 | key=D | maintain_solutions
STEM: You have a Microsoft Power Bl project that contains a semantic model. You plan to use Azure DevOps for version control.You need to modify the .gitignore file to prevent the data values from the data sources from being pushed to the repository. Which file should you reference?
OPTS: A) unappliedChanges.json || B) model.bim || C) cache.abf || D) localSettings.json
EXPL: When using Power BI Project (.pbip) with Git integration:The .pbip project separates model metadata (schema, measures, relationships, etc.) from actual data values.The localSettings.json file stores machine-specific and environment-specific settings, including data source credentials and local configurations. These should not be checked into version control to avoid exposing sensitive information or environment-specific configs.Other options:unappliedChanges.json # tracks unsaved changes, not data values.model.bim # defines the semantic model schema (measures, relationships, metadata) and must be included in version control.cache.abf # stores Analysis Services cache data, not part of source 

### q_23d8020d604fa0a1ed4ef3dd690fa81d | key=A,C | maintain_solutions
STEM: You have a Fabric workspace named Workspace1.You need to create a semantic model named Model1 and publish Model1 to Workspace1. The solution must meet the following requirements:Can revert to previous versions of Model1 as required.Identifies differences between saved versions of Model1.Uses Microsoft Power BI Desktop to publish to Workspace1.Can edit item definition files by using Microsoft Visual Studio Code.Which two actions should you perform? Each correct answer presents part of the solution.NOTE: Each correct selection is worth one point.
OPTS: A) Enable Git integration for Workspace1. || B) Save Model1 in Power BI Desktop as a PBIX file. || C) Save Model1 in Power BI Desktop as a PBIP file. || D) Enable users to edit data models in the Power BI service.
EXPL: Requirements:Revert to previous versions of Model1.Identify differences between saved versions.Publish from Power BI Desktop.Edit item definition files with Visual Studio Code.Analysis:To meet version control and difference tracking requirements, you must use Git integration in the Fabric workspace.To enable editing with VS Code, you must use PBIP format (Power BI Project), which saves report/model as a folder with definition JSON files (not PBIX).PBIX is a single binary file, not suitable for Git versioning or editing definition files." Enable users to edit in service " is irrelevant.). Enable Git integration for Workspace1.C). Save Model1 in Power BI Desktop as a PBIP file.

## item_permissions (1) — Item-level access control — https://learn.microsoft.com/en-us/fabric/security/security-overview
### q_2470362ca07541d000e3af591ab71aa2 | key=A | maintain_solutions
STEM: You have a Fabric tenant that contains a workspace named Workspace1 and a user named User1. Workspace1 contains a warehouse named DW1.You share DW1 with User1 and assign User1 the default permissions for DW1.What can User1 do?
OPTS: A) Build reports by using the default dataset. || B) Read the underlying Parquet files from OneLake. || C) Connect to DW1 via the TDS (Tabular Data Stream) endpoint. || D) Read data from the tables in DW1.
EXPL: Comprehensive Detailed ExplanationStep 1: Default permissions when sharing a warehouse in FabricWhen you share a Fabric warehouse (DW1) with a user and assign them default permissions, the user:Gets Build permission by default.Build permission allows the user to:Use the default dataset automatically created for the warehouse.Build reports and dashboards against that dataset.It does not grant direct query permissions to the underlying tables or files.Step 2: Analyze the optionsA). Build reports by using the default dataset. #Correct. Sharing a warehouse gives Build permission on the warehouse's default dataset.User1 can create Power BI reports but cannot directly query the warehouse via SQL.B

## unmapped (1) —  — NO DOC
### q_d5a73496345dad8cca0f472d4c3809c7 | key=C | semantic_models
STEM: You have a Fabric tenant that contains a Microsoft Power Bl report named Report 1. Report1 includes a Python visual. Data displayed by the visual is grouped automatically and duplicate rows are NOT displayed.You need all rows to appear in the visual. What should you do?
OPTS: A) Reference the columns in the Python code by index. || B) Modify the Sort Column By property for all columns. || C) Add a unique field to each row. || D) Modify the Summarize By property for all columns.
EXPL: To ensure all rows appear in the Python visual within a Power BI report, option C, adding a unique field to each row, is the correct solution. This will prevent automatic grouping by unique values and allow for all instances of data to be represented in the visual. References = For more on Power BI Python visuals and how they handle data, please refer to the Power BI documentation.

## storage_modes (1) — Storage modes: Import, DirectQuery, Dual, Direct Lake — https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-storage-mode
### q_2251c61d6ce773a8d5ba5e992dbeead1 | key=C | semantic_models
STEM: You have Fabric tenant.You need to create a sematic model that delivers fast report rendering, minimizes query latency, and maximizes flexibility for DAX calculations.Which storage mode should you select?
OPTS: A) Composite Mode || B) Direct Lake || C) Import || D) DirectQuery
EXPL: 

## deployment_pipelines (1) — Deployment pipelines — https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro
### q_ffabc26c291c16b84d52654637f6ad98 | key=C | maintain_solutions
STEM: You have a Fabric deployment pipeline that includes three stages named Development, Test, and Production.Each stage is assigned to its own workspace on a Fabric capacity.A paginated report in the Development workspace connects to a semantic model in the same workspace.You deploy both the paginated report and the semantic model from the Development workspace to the Test workspace.After the deployment, users report that the paginated report in Test still returns data from the semantic model in Development.You need to ensure that the paginated report in the Test workspace queries the semantic model in the same workspace after deployments.What should you do?
OPTS: A) Configure selective deployment. || B) Configure a data source rule on the semantic model. || C) Configure a data source rule for the paginated report. || D) Reassign the Test workspace.
EXPL: 

## star_schema_dimensional (1) — Star schema and denormalization — https://learn.microsoft.com/en-us/fabric/data-warehouse/dimensional-modeling-overview
### q_b4106a7bcad7b43fc4d877fbcb17b364 | key=C | prepare_data
STEM: You have a Fabric tenant that contains a complex semantic model. The model is based on a star schema and contains many tables, including a fact table named Sales. You need to create a diagram of the model. The diagram must contain only the Sales table and related tables. What should you use from Microsoft Power Bl Desktop?
OPTS: A) data categories || B) Data view || C) Model view || D) DAX query view
EXPL: To create a diagram that contains only the Sales table and related tables, you should use the Model view (C) in Microsoft Power BI Desktop. This view allows you to visualize and manage the relationships between tables within your semantic model. References = Microsoft Power BI Desktop documentation outlines the functionalities available in Model view for managing semantic models.

## fabric_data_agent (1) — Fabric data agent — https://learn.microsoft.com/en-us/fabric/data-science/concept-data-agent
### q_da7738242ca2082e4de2bf9d193e5c66 | key=B | semantic_models
STEM: You are building a Microsoft Fabric solution that will use a Microsoft Power Bl semantic model named Model 1 as a data source Users will ask plain-English Questions about sales measures and dimensions in Modell, You need to ensure that the solution generates answers grounded in Modell. The solution must be reusable outside a single Power Bl report What should you use?
OPTS: A) Copilot in Microsoft Power Bl || B) A Fabric data agent || C) A Dataflow Gen2 || D) A Fabric pipeline
EXPL: 

## workspace_roles (1) — Workspace roles — https://learn.microsoft.com/en-us/fabric/fundamentals/roles-workspaces
### q_668f88446dc27f8826b4985d283b23ba | key=B,D,E | maintain_solutions
STEM: You need to provide Power Bl developers with access to the pipeline. The solution must meet the following requirements:* Ensure that the developers can deploy items to the workspaces for Development and Test.* Prevent the developers from deploying items to the workspace for Production.* Follow the principle of least privilege.Which three levels of access should you assign to the developers? Each correct answer presents part of the solution. NOTE: Each correct answer is worth one point.
OPTS: A) Build permission to the production semantic models || B) Admin access to the deployment pipeline || C) Viewer access to the Development and Test workspaces || D) Viewer access to the Production workspace || E) Contributor access to the Development and Test workspaces || F) Contributor access to the Production workspace
EXPL: To meet the requirements, developers should have Admin access to the deployment pipeline (B), Contributor access to the Development and Test workspaces (E), and Viewer access to the Production workspace (D).This setup ensures they can perform necessary actions in development and test environments without having the ability to affect production. References = The Power BI documentation on workspace access levels and deployment pipelines provides guidelines on assigning appropriate permissions.

## lakehouse_vs_warehouse (1) — Lakehouse vs Warehouse selection — https://learn.microsoft.com/en-us/fabric/fundamentals/decision-guide-lakehouse-warehouse
### q_608342f5ec1f69530f6568da275306fc | key=A | prepare_data
STEM: You are the administrator of a Fabric workspace that contains a lakehouse named Lakehouse1. Lakehouse1 contains the following tables:* Table1: A Delta table created by using a shortcut* Table2: An external table created by using Spark* Table3: A managed tableYou plan to connect to Lakehouse1 by using its SQL endpoint. What will you be able to do after connecting to Lakehouse1?
OPTS: A) ReadTable3. || B) Update the data Table3. || C) ReadTable2. || D) Update the data in Table1.
EXPL: 

## capacity_management (1) — Capacity, CU, throttling, and smoothing — https://learn.microsoft.com/en-us/fabric/enterprise/licenses
### q_49c3c80ef2311aa0bfaedf209fd7b223 | key=B | maintain_solutions
STEM: You need to recommend which type of fabric capacity SKU meets the data analytics requirements for the Research division. What should you recommend?
OPTS: A) EM || B) F || C) P || D) A
EXPL: You need to recommend which type of Fabric capacity SKU meets the data analytics requirements for the Research division.Requirement: "The Research division workspaces must use a dedicated, on-demand capacity that has per- minute billing." Fabric capacity SKUs:F (Fabric) = dedicated Fabric capacity, available on pay-as-you-go with per-minute billing.P (Premium) and EM are Power BI capacities (not Fabric-native).A refers to Azure Analysis Services capacity.The only correct option is F SKU.

## visual_query_editor (1) — Visual query editor — https://learn.microsoft.com/en-us/fabric/data-engineering/visual-query-editor
### q_286d8310e8cf7e12c745d7e8e4022535 | key=F | prepare_data
STEM: You have a Fabric tenant that contains a lakehouse. You plan to use a visual query to merge two tables.You need to ensure that the query returns all the rows that are present in both tables. Which type of join should you use?
OPTS: A) left outer || B) full outer || C) right outer || D) left anti || E) right anti || F) inner
EXPL: 
