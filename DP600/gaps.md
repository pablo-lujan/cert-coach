# DP600 — gap / authoring queue

Generated 2026-10-22T15:29:24.358Z

- DAG nodes: 35
- Gradeable questions: 74
- Nodes with gradeable items: 36
- **Empty nodes (NO_BANK_ITEM): 0**
- Non-gradeable/interactive dumps: 43

This file does not contain invented answers. Empty nodes need authored questions
or an explicit decision to leave them as theory-only. Interactive dumps are
inspiration for reconstruction; they cannot be graded until options + a verified
answer exist.

## Empty nodes

## Interactive / unanswerable dumps

### `q_a1faf58ca05fe9692341548685f5e943`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, ocr_suspect, explanation_noise
- options: no · answer: no

You have a Fabric warehouse that contains the following data.The data has the following characteristics:* Each customer is assigned a unique CustomerlD value.* Each customer is associated to a single SalesRegion value.* Each customer is associated to a single CustomerAddress value.* The Customer table contains 5 million rows.* All foreign key values are non-null.You need to create a view to denormalize the data into a customer dimension that contains one row per distinct CustomerlD value. The solution must minimize query processing time and resources.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.

Explanation excerpt:

xplanation:The goal is to denormalize the data into a customer dimension with one row per distinct CustomerID, minimizing query processing time and resources. Since each customer is associated with a single SalesRegion and a single CustomerAddress, and all foreign key values are non-null, a left outer join is appropriate to ensure all customers from the Customer table are included, even if there are any unexpected missing addresses (though the problem states each customer has a single address). However, given the non-null foreign key constraint, an inner join could also work, but left outer join is safer and aligns with denormalization to ensure completeness.The join condition should link th

### `q_0f7bc6c9000bff7e0be9245c67728acc`

- node: `dataflows_gen2`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are creating a dataflow in Fabric to ingest data from an Azure SQL database by using a T-SQL statement.You need to ensure that any foldable Power Query transformation steps are processed by the Microsoft SQL Server engine.How should you complete the code? To answer, drag the appropriate values to the correct targets. Each value may be used once, more than once, or not at all. You may need to drag the split bar between panes or scroll to view content.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:You should complete the code as follows:TableNativeQueryEnableFoldingIn Power Query, using Table before the SQL statement ensures that the result of the SQL query is treated as a table. NativeQuery allows a native database query to be passed through from Power Query to the source database. The EnableFolding option ensures that any subsequent transformations that can be folded will be sent back and executed at the source database (Microsoft SQL Server engine in this case).

### `q_797ffd2d73ad80577ad2a7cdc9e1e187`

- node: `xmla_endpoint`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Microsoft Entra tenant named contoso.com and an external user named userl@fabrikam.com.You have a Fabric workspace named Workspace1 that contains a semantic model named Model! and a report named Report 1. User1@fabrikam.com has access to Report1.You enable read-write on the XML for Analysis (XMLA) endpoint to provide advanced semantic modeling by using DAX Studio.You need to provide user! @fabrikam.com with a URL that will enable connectivity by using DAX Studio.How should you complete the URL? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_e11c07c3f83957b847d2e931b4060344`

- node: `eventhouse_kql`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric eventhouse that contains a KQL database. The database contains a table named TaxiData that stores the following data.You need to create a column named FirstPickupDateTime that will contain the first value of each hour from tpep_pickup_datetime partitioned by payment_type.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationWe have a KQL table (TaxiData) with columns:VendorIDtpep_pickup_datetime (timestamp)payment_typetotal_amountThe requirement:Create a new column FirstPickupDateTimeIt should contain the first pickup timestamp per hourPartitioning should be done by payment_typeStep 1: Which windowing function?row_cumsum # running cumulative sum (not needed here).row_rank_dense # assigns ranks without gaps, but does not guarantee minimum value only.row_rank_min # gives the first/minimum value in each window partition. # Correct.row_window_session # sessionization of events, not required.So, the correct function is row_rank_min.Step 2: Which comparison operator?We nee

### `q_6839e62e3e9385c410416c2039c068db`

- node: `onelake_catalog`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to recommend a solution to group the Research division workspaces.What should you include in the recommendation? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationThe requirement is to logically group the Research division workspaces and support filtering in the OneLake data hub.Why Domain?Microsoft Fabric allows you to assign workspace domains (e.g., Finance, HR, Research).This provides a logical grouping of workspaces within the organization.Domains are the only supported way to enable filtering in OneLake data hub by department.Capacity or tenant grouping would not allow filtering by department in OneLake.Why OneLake data hub?The OneLake data hub is the centralized interface to browse and discover data assets across the organization.With workspace domains configured, users can filter directly in the OneL

### `q_097c9048da8424a6d013ec9a4d4ecb4a`

- node: `dax_fundamentals`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a semantic model that contains the following tables:* Sales* Product* LocationYou are creating a DAX measure named Measure1 that will calculate the percentage of all the sales of a selected product. Heasure1 will use the following DAX formula.For each of the following statements, select Yes if the statement is true. Otherwise, select No. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_1d8c60283ce4dc3c76c0e6bec42c2b00`

- node: `semantic_model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric semantic model named Modell that contains a table named Sales Sales contains one million tows and uses Import storage mode Model1 includes 50 DAX formulas that reference the Sales table and two DAX measures named Sales Quantity and Sales Quantity LY and 15 other measures.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_d3c20820622bc5e26df20650ced21b66`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a warehouse named Warehouse1. Warehouse1 contains three schemas named schemaA, schemaB. and schemaC You need to ensure that a user named User1 can truncate tables in schemaA only.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:GRANT ALTER ON SCHEMA::schemaA TO User1;The ALTER permission allows a user to modify the schema of an object, and granting ALTER on a schema will allow the user to perform operations like TRUNCATE TABLE on any object within that schema. It is the correct permission to grant to User1 for truncating tables in schemaA.References =GRANT Schema PermissionsPermissions That Can Be Granted on a Schema

### `q_e1a39c1b3bd56d287fb4ac9d3f3695cd`

- node: `workspace_roles`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace named Workspace1.You have three groups named Group1, Group2, and Group3.You need to assign a workspace role to each group. The solution must follow the principle of least privilege and meet the following requirements:Group1 must be able to write data to Workspace1, but be unable to add members to Workspace1.Group2 must be able to configure and maintain the settings of Workspace1.Group3 must be able to write data and add members to Workspace1, but be unable to delete Workspace1.Which workspace role should you assign to each group? To answer, drag the appropriate roles to the correct groups. Each role may

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationWorkspace Roles in Microsoft Fabric (same as Power BI workspaces):ViewerCan only read/view content.Cannot create or edit.ContributorCan create and write data (datasets, reports, semantic models).Cannot manage permissions or workspace settings.MemberCan create and edit content.Can also add/remove people to the workspace (except Admins).Cannot delete the workspace itself.AdminFull control: can configure settings, add/remove members, and delete the workspace.Step 1: Group1 RequirementsMust be able to write data.Must NOT be able to add members.# Contributor (can write but cannot manage membership).Step 2: Group2 RequirementsMust be able to configure a

### `q_a22e44435a31582365e747fd3bf622a8`

- node: `deployment_pipelines`
- flags: explanation_noise
- options: yes · answer: yes

You have a Fabric tenant that contains a workspace named Workspace1. Workspace1 contains a data pipeline named Pipeline1 and a lakehouse named Lakehouse1.You perform the following actions:Create a workspace named Workspace2.Create a deployment pipeline named DeployPipeline1 that will deploy items from Workspace1 to Workspace2.Add a folder named Folder1 to Workspace1.Move Lakehouse1 to Folder1.Run DeployPipeline1.Which structure will Workspace2 have when DeployPipeline1 is complete?

Explanation excerpt:

Scenario:Workspace1 contains: Pipeline1 and Lakehouse1.A folder named Folder1 is created in Workspace1.Lakehouse1 is moved into Folder1.A deployment pipeline DeployPipeline1 deploys from Workspace1 # Workspace2.Key Behavior:Deployment pipelines in Microsoft Fabric maintain the folder hierarchy of items when deploying between workspaces.If an item (Lakehouse1) is placed in a folder (Folder1), the same folder structure is replicated in the target workspace.Items not placed in the folder (Pipeline1) remain at the root level.Result in Workspace2 after deployment:Pipeline1 remains at the root.Lakehouse1 is placed inside Folder1.

### `q_bb0e804a5fb168f9f36e7e007d2d4551`

- node: `spark_notebooks`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have an Azure Data Lake Storage Gen2 account named storage! that contains a Parquet file named sales.parquet.You have a Fabric tenant that contains a workspace named Workspace1.Using a notebook in Workspace1, you need to load the content of the file to the default lakehouse. The solution must ensure that the content will display automatically as a table named Sales in Lakehouse explorer.How should you complete the code? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Step 1 - Read the Parquet file into a DataFramedf = spark.read.parquet( " abfss://fs1@storage1.dfs.core.windows.net/files/sales.parquet " ) This correctly loads the Parquet data into Spark.Step 2 - Write into the Lakehouse as a managed tableIf we want the result to be registered as a Lakehouse table and automatically appear in Lakehouse Explorer, we must:Write the data in delta format (because Fabric Lakehouse tables are Delta tables).Save the table under the tables folder, not files.So the correct code is:df.write.mode( " overwrite " ).format( " delta " ).saveAsTable( " tables/sales " ) Final Answer:Format: deltaSaveAsTable Path: tables/salesReferences:Lakehouse tables in Microso

### `q_73c5b2a91200bb9a830c39f2b05b11e7`

- node: `eventhouse_kql`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric eventhouse named Eventhousel that contains a table named Weatherdata. A sample of the data in Weatherdata is shown in the following table.You plan to use a KQL queryset to manipulate the data in Eventhouse1. The result set must have the following columns.You need to build the query.Which four KQL statements should you use in sequence? To answer, move the appropriate statements from the list of statements to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationStep 1: Understanding the requirementWe need a KQL query that:Reads data from Weatherdata.Orders by Datetime.Calculates Delta_temperature as the difference between the current row and the preceding row.Returns the final columns: Datetime, Lat, Long, Temperature, Delta_temperature.Step 2: Evaluate the provided statementsWeatherdata # Starts the query with the source table.| sort by Datetime asc # Ensures chronological order, required for prev() to work correctly.| extend Delta_temperature = Temperature - prev(Temperature) # Computes difference between the current row and the previous row's temperature.| project Datetime, Lat, Long, Temperature, Del

### `q_e2ed42da033c55639bd92d59588a05e7`

- node: `(unmapped)`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric warehouse that contains a table named Sales.Orders. Sales.Orders contains the following columns.You need to write a T-SQL query that will return the following columns.How should you complete the code? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:For the PeriodDate that returns the first day of the month for OrderDate, you should use DATEFROMPARTS as it allows you to construct a date from its individual components (year, month, day).For the DayName that returns the name of the day for OrderDate, you should use DATENAME with the weekday date part to get the full name of the weekday.The complete SQL query should look like this:SELECT OrderID, CustomerID,DATEFROMPARTS(YEAR(OrderDate), MONTH(OrderDate), 1) AS PeriodDate,DATENAME(weekday, OrderDate) AS DayNameFROM Sales.OrdersSelect DATEFROMPARTS for the PeriodDate and weekday for the DayName in the answer area.

### `q_79b30101faf0857faf4421d5ffc26734`

- node: `(unmapped)`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a data warehouse that contains the following tables:You have a T-SQL query named Query1 that contains the following statements.For each of the following statements, select Yes if the statement is true. Otherwise, select No. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_378907aa07fead50db850cc7c2e08346`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric warehouse that contains a table named Sales.Products. Sales.Products contains the following columns.You need to write a T-SQL query that will return the following columns.How should you complete the code? To answer, select the appropriate options in the answer area.

Explanation excerpt:

xplanation:For the HighestSellingPrice, you should use the GREATEST function to find the highest value from the given price columns. However, T-SQL does not have a GREATEST function as found in some other SQL dialects, so you would typically use a CASE statement or an IIF statement with nested MAX functions. Since neither of those are provided in the options, you should select MAX as a placeholder to indicate the function that would be used to find the highest value if combining multiple MAX functions or a similar logic was available.For the TradePrice, you should use the COALESCE function, which returns the first non-null value in a list.The COALESCE function is the correct choice as it wil

### `q_1b350b2694bcf09a96f36d8d9fcafc26`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a workspace named Workspace1. Workspace1 contains a lakehouse named I.H1 and a warehouse named DW1. I.H1 contains a table named signindata that is in the dho schema.You need to create a stored procedure in DW1 that deduplicates the data in the signindata table.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Scenario RecapFabric tenant # Workspace1Contains:Lakehouse LH1 (with table signindata in schema dho)Warehouse DW1Task: Create a stored procedure in DW1 that deduplicates rows in signindata.Step 1: Stored procedure structureIn T-SQL, stored procedures begin with:ASBEGIN-- logicENDSo the correct option for the first blank is BEGIN.BEGIN DISTRIBUTED TRANSACTION is not needed because we are not spanning multiple servers or needing distributed transactions.SET is not the right way to start the logic block.Step 2: Deduplication logicTo remove duplicates from signindata, the query should return unique rows.The simplest way is:SELECT DISTINCT PersonID, FirstName, LastNameFROM dho.signinda

### `q_bb79b93278ac02887efd2deee585bc28`

- node: `semantic_model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a Microsoft Power Bl report named Report 1.Report1 is slow to render. You suspect that an inefficient DAX query is being executed.You need to identify the slowest DAX query, and then review how long the query spends in the formula engine as compared to the storage engine.Which five actions should you perform in sequence? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:To identify the slowest DAX query and analyze the time it spends in the formula engine compared to the storage engine, you should perform the following actions in sequence:From Performance analyzer, capture a recording.View the Server Timings tab.Enable Query Timings and Server Timings. Run the query.View the Query Timings tab.Sort the Duration (ms) column in descending order by DAX query time.

### `q_947d49a96a988022b4bc697655cd897c`

- node: `storage_modes`
- flags: has_images, needs_vision, interactive_item, ocr_suspect, explanation_noise
- options: no · answer: no

You have a Microsoft Power B1 report and a semantic model that uses Direct Lake mode. From Power Si Desktop, you open Performance analyzer as shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The Direct Lake fallback behavior is set to: DirectQueryOnlyThe query for the table visual is executed by using: DirectQueryIn the context of Microsoft Power BI, when using DirectQuery in Direct Lake mode, there is no caching of data and all queries are sent directly to the underlying data source. The Performance Analyzer tool shows the time taken for different operations, and from the options provided, it indicates that DirectQuery mode is being used for the visuals, which is consistent with the Direct Lake setting. DirectQueryOnly as the fallback behavior ensures that only DirectQuery will be used without reverting to import mode.

### `q_bdeaf2af9a2f7f301bbb41b965d90b1e`

- node: `calculation_groups`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Microsoft Power Bl semantic model that is used by your company ' s finance and sales departments for monthly reporting. The semantic model contains two explicit measures named sales Amount and Orders and a measure named KPI Title that returns text for dynamic visual titles.You need to implement a calculation group named Time Intelligence that contains a column named Time Calculation. The solution must meet the following requirements* Apply time-intelligence patterns to both explicit measures by using SELECTEDMEASURE().* Format only the yoy% calculation item as a percentage.What should you configure ' To answer, select the appropriate options in the answer area.NOTE: Each correct s

Explanation excerpt:

xplanation:

### `q_f4bb163d3e929d040c77bb7efb331820`

- node: `onelake_foundation`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace named Workspace1 and an Azure Data Lake Storage Gen2 account named storage " !. Workspace1 contains a lakehouse named Lakehouse1.You need to create a shortcut to storage! in Lakehouse1.Which connection and endpoint should you specify? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:When creating a shortcut to an Azure Data Lake Storage Gen2 account in a lakehouse, you should use the abfss (Azure Blob File System Secure) connection string and the dfs (Data Lake File System) endpoint. The abfss is used for secure access to Azure Data Lake Storage, and the dfs endpoint indicates that the Data Lake Storage Gen2 capabilities are to be used.

### `q_72b3eea4c0170701bac9dd9666d3d7bd`

- node: `delta_parquet`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains lakehouse named Lakehouse1. Lakehouse1 contains a Delta table with eight columns. You receive new data that contains the same eight columns and two additional columns.You create a Spark DataFrame and assign the DataFrame to a variable named df. The DataFrame contains the new data. You need to add the new data to the Delta table to meet the following requirements:* Keep all the existing rows.* Ensure that all the new data is added to the table.How should you complete the code? To answer, select the appropriate options in the answer area.

Explanation excerpt:

xplanation:o add new data to the Delta table while meeting the specified requirements:You should use the append mode to ensure that all new data is added to the table without affecting the existing rows.You should set the mergeSchema option to true to allow the schema of the Delta table to be updated with the new columns found in the DataFrame.The completed code would look like this:df.write.format( " delta " ).mode( " append " )option( " mergeSchema " , " true " )saveAsTable( " Lakehouse1.TableName " )

### `q_f2c50cdf134a72ef3afe107782049fad`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric warehouse named Watehousel that contains a table named TaxiTrips. TaxiTrips contains the following columns.You need to create a query that shows the top three taxi companies based on the total miles traveled.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_d21380a8f7fd19490f4f236ab07d000a`

- node: `spark_notebooks`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace that uses the default Spark starter pool and runtime version 1,2.You plan to read a CSV file named Sales.raw.csv in a lakehouse, select columns, and save the data as a Delta table to the managed area of the lakehouse. Sales_raw.csv contains 12 columns.You have the following code.For each of the following statements, select Yes if the statement is true. Otherwise, select No. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The Spark engine will read only the ' SalesOrderNumber ' , ' OrderDate ' , ' CustomerName ' , ' UnitPrice ' columns from Sales_raw.csv. - Yes Removing the partition will reduce the execution time of the query. - No Adding inferSchema= ' true ' to the options will increase the execution time of the query. - Yes The code specifies the selection of certain columns, which means only those columns will be read into the DataFrame. Partitions in Spark are a way to optimize the execution of queries by organizing the data into parts that can be processed in parallel. Removing the partition could potentially increase the execution time because Spark would no longer be able to process the da

### `q_c21dc961daa4ef6376463bb488a58c33`

- node: `semantic_model_performance`
- flags: has_images, needs_vision, explanation_noise
- options: yes · answer: yes

Note: This question is part of a series of questions that present the same scenario. Each question in the series contains a unique solution that might meet the stated goals. Some question sets might have more than one correct solution, while others might not have a correct solution.After you answer a question in this section, you will NOT be able to return to it. As a result, these questions will not appear in the review screen.You have a Fabric tenant that contains a semantic model named Model1.You discover that the following query performs slowly against Model1.You need to reduce the execution time of the query.Solution: You replace line 4 by using the following code:Does this meet the goa

Explanation excerpt:

The command:DESCRIBE DETAIL CustomerReturns metadata about the Delta table, such as format, schema, partitioning, size, number of files, and creation/modification timestamps.However, it does not provide information about whether maintenance tasks (such as OPTIMIZE, VACUUM, or Z-Ordering) were performed on the table.To check maintenance history, you would typically use:DESCRIBE HISTORY Customerwhich shows operations executed on the table (e.g., OPTIMIZE, VACUUM, MERGE).Since DESCRIBE DETAIL does not satisfy the requirement, the solution does not meet the goal.Reference:DESCRIBE DETAIL in Delta LakeDESCRIBE HISTORY in Delta Lake

### `q_78a05519cbac1856079f4f57da890643`

- node: `dataflows_gen2`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains two lakehouses.You are building a dataflow that will combine data from the lakehouses. The applied steps from one of the queries in the dataflow is shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Folding in Power Query refers to operations that can be translated into source queries. In this case, " some " of the steps can be folded, which means that some transformations will be executed at the data source level. The steps that cannot be folded will be executed within the Power Query engine. Custom steps, especially those that are not standard query operations, are usually executed within Power Query engine rather than being pushed down to the source system.References =Query folding in Power QueryPower Query M formula language

### `q_eaaff441d3707d6334628f07e03d604d`

- node: `calculation_groups`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a semantic model named Model1.Modell contains a table named TemperatureUnit. TempetatuieUnit contains a column named Unit. Unit contains manually added options for Celsius and Fahrenheit.Model1 contains the following measures:You need to add a dynamic format string to the [TemperatureDisplay] measure to enable users to switch display values between metric (Celsius) and imperial (Fahrenheit).How should you complete the DAX expression? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_9f6e31025fbf638862a272d4887ffbd7`

- node: `item_permissions`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a workspace named Workspace1 and a user named DBUser.Workspace1 contains a lakehouse named Lakehousel. DBUser does NOT have access to the tenant.You grant DBUser access to Lakehouse1 as shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:In Microsoft Fabric, the OneLake endpoint allows users with appropriate permissions to read data from a lakehouse, leveraging the unified data storage system. Since DBUser has been granted access to Lakehouse1, they can utilize the OneLake endpoint for reading data. For querying, the OneLake file explorer provides a user interface to interact with and query data within the lakehouse, aligning with DBUser ' s access rights without requiring broader tenant permissions.

### `q_6ea98077b106b2ec4e77ffb0f94b8810`

- node: `large_semantic_model`
- flags: has_images, needs_vision, interactive_item, ocr_suspect, explanation_noise
- options: no · answer: no

You have a Microsoft Power B1 semantic model that uses Import mode and a SQL source. The semantic model contains a table named Tablet. Table1 contains more than 100 million lows and a datetime column named OrderDateTimp.You discover that refreshing Table! takes longer than expected.You need to implement incremental refresh for Table1. The solution must ensure that Tablet is refreshed as quickly as possible Which two actions should you perform in Power Query Editor? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:

### `q_0e2185cce390807eac4f0b4a2eb50610`

- node: `dataflows_gen2`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace that contains a Dataflow Gen2 query. The query returns the following data.You need to filter the results to ensure that only the latest version of each customer ' s record is retained. The solution must ensure that no new columns are loaded to the semantic model.Which four actions should you perform in sequence in Power Query Editor? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationWe have a table with:CustomerID # unique IDCustomerName # customer's nameVersionDate # timestamp representing version historyThe requirement:Keep only the latest record per customer.Ensure no new technical columns (like max version date) remain in the semantic model.Step 1: Identify latest version per customerWe need to determine the latest VersionDate for each CustomerID.Use Group By CustomerID and calculate Max of VersionDate.This creates a mapping of CustomerID # latest VersionDate.Step 2: Filter to keep only latest recordsJoin or filter original data so that only rows with VersionDate = Max(VersionDate) are retained.This ensures that only the 

### `q_d01e59366d1990a2df5eaf6e70452970`

- node: `star_schema_dimensional`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace that contains a large warehouse.You plan to create a lakehouse named Lakehousel for a sales dataset. Lakehousel will contain the following tables:* Sales: Contains sales transactions* Stores: Contains a unique list of store names and locations* Loyalty: Contains a list of customers and their preferred stores* Customers: Contains a unique list of customer names and addresses* Products: Contains a unique list of available products and their descriptions You need to configure a star schema for Lakehousel.Which table should you define as the fact table, and which type of relationship should you configure from the Sales table to the Customers table? To answer, select t

Explanation excerpt:

xplanation:

### `q_cc52c209ee84d4f8309105cac060371f`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a workspace named Workspace1. Workspace1 contains a lakehouse named Lakehouse1 and a warehouse named Warehouse1.You need to create a new table in Warehouse1 named POSCustomers by querying the customer table in Lakehouse1.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Step 1 - Creating the new table from a queryTo create a table in a SQL warehouse using a query, the correct syntax is:CREATE TABLE < table_name > AS SELECT ...So we must select:CREATE TABLE dbo.POSCustomers AS SELECTStep 2 - Selecting the source tableSince the data source is the Lakehouse1 table Customer, the fully qualified name is:lakehouse1.dbo.CustomerFinal Answer:CREATE TABLE dbo.POSCustomers AS SELECTpostalcode,categoryFROM lakehouse1.dbo.Customer;References:CREATE TABLE AS SELECT (CTAS) in Fabric WarehouseFabric Lakehouse and Warehouse interoperability

### `q_ae9f57a956f91f12e6603f7bbcd69fbe`

- node: `lakehouse_vs_warehouse`
- flags: explanation_noise
- options: yes · answer: yes

You have a Fabric tenant that contains a lakehouse named Lakehouse1.You need to prevent new tables added to Lakehouse1 from being added automatically to the default semantic model of the lakehouse.What should you configure? (5)

Explanation excerpt:

To prevent new tables added to Lakehouse1 from being automatically added to the default semantic model, you should configure the semantic model settings. There should be an option within the settings of the semantic model to include or exclude new tables by default. By adjusting these settings, you can control the automatic inclusion of new tables.References: The management of semantic models and their settings would be covered under the documentation for the semantic layer or modeling features of the Fabric tenant ' s lakehouse solution.

### `q_cb305f34f30d80995b18c3f6f02faadd`

- node: `pipelines_copy_activity`
- flags: explanation_noise
- options: yes · answer: yes

You have a Fabric tenant.You are creating a Fabric Data Factory pipeline.You have a stored procedure that returns the number of active customers and their average sales for the current month.You need to add an activity that will execute the stored procedure in a warehouse. The returned values must be available to the downstream activities of the pipeline.Which type of activity should you add?

Explanation excerpt:

In a Fabric Data Factory pipeline, to execute a stored procedure and make the returned values available for downstream activities, the Lookup activity is used. This activity can retrieve a dataset from a data store and pass it on for further processing. Here's how you would use the Lookup activity in this context:Add a Lookup activity to your pipeline.Configure the Lookup activity to use the stored procedure by providing the necessary SQL statement or stored procedure name.In the settings, specify that the activity should use the stored procedure mode.Once the stored procedure executes, the Lookup activity will capture the results and make them available in the pipeline's memory.Downstream a

### `q_37abe0dc7bb5e978412bae0fdf5e6e85`

- node: `star_schema_dimensional`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a warehouse named WH1. You run the following T-SQL query against WH1.For each of the following statements, select Yes if the statement is true. Otherwise, select No. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:We are analyzing the query:SELECT e.[WWI Employee ID],e.Employee,e.[Preferred Name],gdr.[WWI Employee ID] AS [Direct Report ID] ,gdr.Employee AS [Direct Report]FROM Dimension.Employee AS eOUTER APPLY Dimension.GetDirectReports(e.[Employee Key]) AS gdr;Key concepts:APPLY operator: Used to join a table with a table-valued function.OUTER APPLY ensures all rows from the left (Employee) are returned, even if the function returns no rows (similar to LEFT JOIN).Table-valued function (TVF): Returns a set of rows (unlike scalar functions, which return a single value).The function executes once per row from the left table, not once for the whole query.Evaluating each statement:" Dimension.G

### `q_912a541a40e217211bc33357c4633640`

- node: `rls_cls_ols`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a workspace named Workspace1. Workspace1 contains a warehouse named DW1. DW1 contains two tables named Employees and Sales. All users have read access to DW1.You need to implement access controls to meet the following requirements:For the Sales table, ensure that the users can see only the sales data from their respective region.For the Employees table, restrict access to all Personally Identifiable Information (PII).Maintain access to unrestricted data for all the users.What should you use for each table? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Requirement AnalysisSales table # Users should only see sales data for their own region.This requires filtering rows based on a condition (e.g., Region = User's Region).The correct feature: Row-level security (RLS).Employees table # Restrict access to Personally Identifiable Information (PII) while allowing access to non- sensitive columns.This requires restricting access to specific columns (such as SSN, phone, address, etc.), but leaving others visible.The correct feature: Column-level security.Maintain access to unrestricted data for all users # Both RLS and column-level security allow users to continue accessing non-restricted data.Why Other Options Are Not CorrectItem permiss

### `q_6bf91674a8e82ad5ca538a24d6f9b7ac`

- node: `spark_notebooks`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a lakehouse named Lakehouse1. Lakehouse1 contains a table named Nyctaxi_raw. Nyctaxi_raw contains the following columns.You create a Fabric notebook and attach it to lakehouse1.You need to use PySpark code to transform the data. The solution must meet the following requirements:* Add a column named pickupDate that will contain only the date portion of pickupDateTime.* Filter the DataFrame to include only rows where fareAmount is a positive number that is less than 100.How should you complete the code? To answer, select the appropriate options in the answer area. NOTE:Each correct selection is worth one point.

Explanation excerpt:

xplanation:Add the pickupDate column: .withColumn( " pickupDate " , df[ " pickupDateTime " ].cast( " date " )) Filter the DataFrame: .filter( " fareAmount > 0 AND fareAmount < 100 " ) In PySpark, you can add a new column to a DataFrame using the .withColumn method, where the first argument is the new column name and the second argument is the expression to generate the content of the new column. Here, we use the .cast( " date " ) function to extract only the date part from a timestamp. To filter the DataFrame, you use the .filter method with a condition that selects rows where fareAmount is greater than0 and less than 100, thus ensuring only positive values less than 100 are included.

### `q_91b508cca82c755e5285432e21ff2204`

- node: `storage_modes`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to design a semantic model for the customer satisfaction report.Which data source authentication method and mode should you use? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:For the semantic model design required for the customer satisfaction report, the choices for data source authentication method and mode should be made based on security and performance considerations as per the case study provided.Authentication method: The data should be accessed securely, and given that row-level security (RLS) is required for users executing T-SQL queries, you should use an authentication method that supports RLS.Service principal authentication is suitable for automated and secure access to the data, especially when the access needs to be controlled programmatically and is not tied to a specific user ' s credentials.Mode: The report needs to show data as soon 

### `q_6fea0d4c473684c1c03b9bc22dc31570`

- node: `relationships_cardinality`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a semantic model named Model1.Model1 contains the following tables.

Explanation excerpt:

xplanation:

### `q_f4ce0284581e27a7a30c878a51198865`

- node: `calculation_groups`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that contains a semantic model named Modell.Model1 contains a table named TemperatureUnit. TemperatureUnit contains a column named Unit. Unit contains manually added options foe Celsius and Fahrenheit.Modell contains the following, measures:A measure that contains the following expression.A measure that contains the following expression:[TemperatureMetric] = AVERAGE(Weather[TempC] )A dynamic measure that contains the following expression:[TemperatureDisplay] = VAR Unit = SELECTEDVALUE(TemperatureUnit[Unit] , " Celsius " ) VAR CelsiusValue = [TemperatureMetric] RETURN SWITCH( Unit, " Fahrenheit " , (CelsiusValue * 9/5) + 32, CelsiusValue ) You need to add a dynamic fo

Explanation excerpt:

xplanation:

### `q_6f06ea4ef6b03f8c92524cdbe881b985`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric warehouse that contains two tables named DimDate and Trips.DimDate contains the following fields.Trips contains the following fields.You need to compare the average miles per trip for statutory holidays versus non-statutory holidays.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationStep 1: RequirementWe need to compare the average miles per trip for:Statutory holidays (when IsHoliday = 1)Non-statutory holidays (when IsHoliday = 0)Step 2: Formula for average miles per tripAverage miles per trip = total miles ÷ number of tripsTotal miles # SUM(t.tripDistance)Number of trips # COUNT(t.tripID)So the calculation is:(SUM(t.tripDistance) / COUNT(t.tripID)) AS MilesPerTripStep 3: GroupingWe need a comparison by holiday status.So we must group the results by:GROUP BY d.IsHolidayThis ensures we get two rows: one for IsHoliday = 1 and one for IsHoliday = 0.Step 4: Final QuerySELECTd.IsHoliday,(SUM(t.tripDistance) / COUNT(t.tripID)) AS 

### `q_9a5c4730fedd17d5f8e3cca80e606cac`

- node: `xmla_endpoint`
- flags: explanation_noise
- options: yes · answer: yes

You have a Fabric workspace named Workspace1.Workspace1 contains multiple semantic models, including a model named Model1. Model1 is updated by using an XMLA endpoint.You need to increase the speed of the write operations of the XMLA endpoint.What should you do?

Explanation excerpt:

When using XMLA endpoints to manage and update semantic models in Microsoft Fabric, the performance of write operations (such as processing, structural changes, or metadata deployments from Tabular Editor) is directly influenced by the storage format and how the model is persisted.Why Option A is CorrectBy default, Fabric semantic models use the Small semantic model storage format.To improve write operations performance through XMLA, you must change the workspace setting to use the Large semantic model storage format.The large format uses more efficient storage techniques, supports partitioning, and handles larger models with optimized write capabilities.This setting is applied at the worksp

### `q_a22351052753bcc0b7fc49bdfae0fc3b`

- node: `pipelines_copy_activity`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are implementing a medallion architecture in a single Fabric workspace.You have a lakehouse that contains the Bronze and Silver layers and a warehouse that contains the Gold layer.You create the items required to populate the layers as shown in the following table.You need to ensure that the layers are populated daily in sequential order such that Silver is populated only after Bronze is complete, and Gold is populated only after Silver is complete. The solution must minimize development effort and complexity.What should you use to execute each set of items? To answer, drag the appropriate options to the correct items. Each option may be used once, more than once, or not at all. You may 

Explanation excerpt:

xplanation:To execute each set of items in sequential order with minimized development effort and complexity, you should use the following options:Orchestration pipeline: Use a pipeline with an Invoke pipeline activity. This allows for orchestrating and scheduling the execution of other pipelines, ensuring they run in the correct sequence.Bronze layer: Implement a pipeline Copy activity. This aligns with the table indicating that the Bronze layer uses pipelines with Copy activities for data integration.Silver layer: Implement a pipeline Dataflow activity. The table specifies that Dataflows are used for the Silver layer.Gold layer: Implement a pipeline Stored procedure activity. Stored proced

### `q_54952c00b4c7e3b7424eea00a60439a6`

- node: `t_sql_surface`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace that contains a warehouse named DW1. DW1 contains the following tables and columns.You need to summarize order quantities by year and product. The solution must include the yearly sum of order quantities for all the products in each row.How should you complete the T-SQL statement? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Comprehensive Detailed ExplanationWe need to write a query that summarizes order quantities by year and product, and also include the yearly total for all products in each row.Step 1: What the query needsExtract the year from SalesOrderDetail.ModifiedDate.Join with the Product table to get the product name.Aggregate with SUM(OrderQty).Return grouped data by year and product, with an additional subtotal row per year (all products combined).Step 2: Evaluate the SELECT ClauseWe must extract the year using:YEAR(so.ModifiedDate) AS OrderDateThis converts the ModifiedDate column into a year value for grouping.Step 3: Evaluate the GROUP BY optionsCUBE(YEAR, P.Name) # Produces all combina

