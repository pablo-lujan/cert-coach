# PL300 — gap / authoring queue

Generated 2026-10-22T15:29:24.524Z

- DAG nodes: 27
- Gradeable questions: 159
- Nodes with gradeable items: 28
- **Empty nodes (NO_BANK_ITEM): 0**
- Non-gradeable/interactive dumps: 80

This file does not contain invented answers. Empty nodes need authored questions
or an explicit decision to leave them as theory-only. Interactive dumps are
inspiration for reconstruction; they cannot be graded until options + a verified
answer exist.

## Empty nodes

## Interactive / unanswerable dumps

### `q_0abe1a20869474d0b2af352bdcf027f1`

- node: `workspaces_apps`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You publish the semantic model to the Power BI service.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The completed mapping shown in the answer area is correct. The case is framed around this condition: you publish the semantic model to the power bi service. for each of the following statements, select yes if the statement is true. otherwise, select no. note: each correct selection is. Workspace access is role based. Viewer is read-only, Contributor can create and publish content, Member adds broader collaboration rights, and Admin can manage the workspace and its users. This directly matches the current study-guide objective " Assign workspace roles " . A broader role would grant unnecessary authoring or administration, while Viewer cannot create or publish workspace content.Micr

### `q_70ec5862832d472b54d4e52952f63042`

- node: `data_profiling_cleaning`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You use Power Query Editor to review a query that contains a column named Country.You need to view the following information in the Data preview view for the Country column:; The percentage of values that contain errors.; The count of empty values.What should you enable? To answer, select the appropriate options in the answer area. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to view the following information in the Data preview view for the Country column:; The percentage of values that contain errors.; The count of empty values. Column profile and column distribution expose value frequency, distinct and unique counts, errors, empty values, and statistics for the selected field. Those diagnostics answer a data-quality question without changing the source values. Use the selections preserved in the answer exhibit as the supported configuration. A transformation that replaces, removes, or filters values would change the data before the analyst has quantified the problem; profiling is the diagnostic step. Microsoft 

### `q_d66280e925cca583c33924699a7a2643`

- node: `visual_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are creating a column chart visualization.You configure groups as shown in the Groups exhibit.The visualization appears as shown in the Chart exhibit.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The completed mapping shown in the answer area is correct. The case is framed around this condition: you are creating a column chart visualization. you configure groups as shown in the groups exhibit. the visualization appears as shown in the chart exhibit. for each of the following statements. Visual selection follows the analytical question: line charts show change over time, bars compare categories, scatter charts expose relationships and outliers, KPIs track progress against a target, and AI visuals explain likely drivers.This directly matches the current study-guide objective " Select an appropriate visual " . The other visual or configuration choices encode a different task,

### `q_ef0ddbaff25a7fec0d3f70700459af6a`

- node: `workspaces_apps`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

Your company plans to use Power BI for 20 users in the sales department. The users will perform the following tasks:Access a published Power BI appModify reports in an app workspaceShare dashboards created in My WorkspaceYou need to identify which Power BI licenses are required for the tasks. The solution must use the Power BI (free) licenses, whenever possible.Which license should you identify for each task? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The completed mapping shown in the answer area is correct. The key constraint is to identify which Power BI licenses are required for the tasks. The solution must use the Power BI (free) licenses, whenever possible. A Power BI app distributes a curated selection of workspace content to defined audiences without granting those recipients workspace authoring rights. App access is therefore distinct from workspace membership. This directly matches the current study-guide objective " Configure and update an app " . Adding recipients as workspace members exposes the authoring environment; an app is the curated distribution boundary for consumers. This keeps consumption access separate 

### `q_8b80a00c214b5fca9300ac55a3530a70`

- node: `star_schema_model`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You plan to create a Power BI semantic model to analyze attendance at a school. Data will come from two separate views named View1 and View? in an Azure SQL database. View1 contains the columns shown in the following table.View2 contains the columns shown in the following table.The views can be related based on the Class ID column.Class ID is the unique identifier for the specified class, period, teacher, and school year. For example, the same class can be taught by the same teacher during two different periods, but the class will have a different class ID.You need to design a star schema data model by using the data in both views. The solution must facilitate the following analysis:The coun

Explanation excerpt:

xplanation:A star schema separates descriptive dimensions from event-level facts. Keeping the fact grain and relationship keys aligned supports correct aggregation and generally produces simpler, more efficient report queries. The required outcome is to design a star schema data model by using the data in both views. The retained answer- area mapping contains the correct selections. The relevant current PL-300 study-guide bullet is " Create fact tables and dimension tables " . Combining descriptive attributes and transactions at mixed grains makes keys and aggregation less predictable than a dimension-to-fact star design. It also preserves predictable filter context and aggregation behavior 

### `q_6cbaab7c042e31e37f105229099ed1dd`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, ocr_suspect, explanation_noise
- options: no · answer: no

You use Power Query Editor to create a query named Products. Products returns the results shown in the following table.You need to shape the data to display a single combination of ProductCategory and ProductID on each row.How should you configure the ProductlDList column? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The required outcome is to shape the data to display a single combination of ProductCategory and ProductID on each row. The completed mapping shown in the answer area is correct. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. Power Query should resolve this requirement before the data enters the semantic model. The chosen transformation preserves the required rows and grain while converting the source layout into an analysis-ready table. The current skills outline describes this competency as " Convert semi-structured data to a table " . This keeps the query output reproducib

### `q_ccfa1bf9ddb54c647cd480276753b7e1`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI table named Customer that contains a field named Email Address.You discover that multiple records contain the same email address.You need to create a calculated column to identify which records have duplicate email addresses.How should you complete the OAX expression for the calculated column? To answer, drag the appropriate values to the correct targets. Each value may be used once, more than once, or not at all. You may need to drag the split bar between panes or scroll to view content NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The selections in the retained answer exhibit are the verified configuration. DAX calculations depend on evaluation context. Aggregators, iterators, and filter-modifying functions must be combined so the expression evaluates the intended rows while retaining or replacing filters only where required. The technical decision turns on how to create a calculated column to identify which records have duplicate email addresses. A measure would not create the persistent row-level field or table needed for sorting, categorization, relationships, or reuse in the model. For exam alignment, this is assessed under " Create calculated tables or columns " in the current study guide. It also pres

### `q_c18760524e2139c1b293477cd41cfb1d`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the Power BI data model shown in the following exhibit.You need to create a measure to count the number of product categories that had products sold during a selected period. How should you complete the DAX expression? To answer, select the appropriate options in the answer area. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The technical decision turns on how to create a measure to count the number of product categories that had products sold during a selected period. The selections in the retained answer exhibit are the verified configuration. Measures are evaluated in the current filter context, whereas calculated columns are stored at refresh. The selected DAX must therefore return the requested result at the correct grain without materializing unnecessary model data. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. The current PL-300 study guide places this under the objective " C

### `q_35f6808b79ae8324457d676fdb3126bf`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are creating a quick measure as shown in the following exhibit.You need to create a monthly rolling average measure for Sales over time-How should you configure the quick measure calculation? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The retained answer area specifies 1) Total Sales; 2) Date; Select a date field; 3) Month. Measures are evaluated in the current filter context, whereas calculated columns are stored at refresh. The selected DAX must therefore return the requested result at the correct grain without materializing unnecessary model data.The technical decision turns on how to create a monthly rolling average measure for Sales over time-How should you configure the quick measure calculation. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement.For exam alignment, this is assessed under " I

### `q_d7c7e7d73edaa9f758b3cc593d99ff94`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

In Power Query Editor, you have three queries named ProductCategory, ProductSubCategory, and Product.Every Product has a ProductSubCategory.Not every ProductsubCategory has a parent ProductCategory.You need to merge the three queries into a single query. The solution must ensure the best performance in Power Query.How should you merge the tables? To answer, drag the appropriate merge types to the correct queries. Each merge type may be used once, more than once, or not at all. You may need to drag the split bar between panes or scroll to view content.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The technical decision turns on how to merge the three queries into a single query. The solution must ensure the best performance in Power Query. The retained answer area specifies 1) Inner -; 2) Left outer -. A merge joins columns from related tables by matching key values. That is the appropriate operation when one output row must contain attributes from both sources; append would stack rows instead. Append stacks records vertically and therefore cannot bring related attributes onto the same row; that requires a key-based merge.The current PL-300 study guide places this under the objective " Merge and append queries " . The join type also preserves the inclusion rule stated in t

### `q_528276ef79e4bbc6ca1fe7b2999137f6`

- node: `transformations`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

Each Region value appears only on the tow where it first occurred. Each subsequent occurrence of the Region value is blank.You need to ensure that every row contains the correct non-blank value The solution must minimize development effort.Which column should you select, and which action should you perform on the column? To answer, select the appropriate options in the answer area. NOTE; Each connect selection is worth one point.

Explanation excerpt:

xplanation:The deciding requirement in this question is to fill each blank Region cell with the most recent non-blank Region value using the fewest transformation steps. Power Query should resolve this requirement before the data enters the semantic model. The chosen transformation preserves the required rows and grain while converting the source layout into an analysis-ready table. Use the selections preserved in the answer exhibit as the supported configuration. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. Microsoft lists this skill in the current PL-300 outline as " Resolve inconsi

### `q_7708ab1539e45dd1e3a51f73ee3f9787`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI semantic model named Model1.You need to create a measure that will display the sales result for all units. The solution must maintain the existing filter.How should you complete the DAX expression? TO answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The completed mapping shown in the answer area is correct. The required outcome is to create a measure that will display the sales result for all units. The solution must maintain the existing filter. The verified expression produces the requested scalar result under report filtering. It uses model relationships and DAX context semantics instead of shifting a dynamic calculation into a static source or calculated column. This directly matches the current study-guide objective " Create single aggregation measures " . An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement.M

### `q_e8e439aaa62b10f23e0e00efd4e6d498`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are profiling data by using Power Query Editor.You have a table named Reports that contains a column named State. The distribution and quality data metrics for the data m State is shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The M transformation belongs in the query pipeline, where source values can be cleaned, split, filled, renamed, or typed consistently. A report visual or DAX measure would operate too late in the process. Use the selections preserved in the answer exhibit as the supported configuration. The relevant context is that you are profiling data by using power query editor. you have a table named reports that contains a column named state. the distribution and quality data metrics for the data m. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. This rationale is anchored to the PL-300 

### `q_65ab02282829eda5a53a18803037a81c`

- node: `relationships`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to design the data model and the relationships for the Customer Details worksheet and the Orders table by using Power BI. The solution must meet the report requirements.For each of the following statement, select Yes if the statement is true, Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. The key constraint is to design the data model and the relationships for the Customer Details worksheet and the Orders table by using Power BI. The opposite cardinality or unnecessary bidirectional filtering can duplicate results, block propagation, or create ambiguity rather than solve the stated model path. The relationship must carry filters from the descriptive table to the transaction table through matching keys. Bidirectional filtering is reserved for a demonstrated need because it can introduce multiple active paths. In Microsoft ' s current exam outline, the corresponding objective is " Define a relationship

### `q_1b63156df7447c83cb52609ecd7a8a15`

- node: `rls_security`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the Power BI data model shown in the following exhibit.You create two row-level security (RLS) roles named Manager and CFO.You plan to publish the semantic model to the Power BI service.You need to create DAX expressions for the RLS filters. The solution must meet the following requirements:; Each manager must see only the data in the Sales and Human Resources tables for their own country.; The CFO must be prevented from seeing the data in the Human Resources table.; The CFO must see the sales data of all countries.How should you complete the DAX expressions to meet the requirements? To answer, drag the appropriate expressions to the correct targets. Each expression may be used once

Explanation excerpt:

xplanation:The completed mapping shown in the answer area is correct. The scenario is asking for a way to create DAX expressions for the RLS filters. The solution must meet the following requirements:; Each manager must see only the data in the Sales and Human Resources tables. RLS is enforced in the semantic model rather than by hiding report objects. Filters must be defined on a table that can propagate to the protected fact rows through a valid relationship path. This directly matches the current study-guide objective " Implement row-level security roles " . Report filters and hidden visuals are not security controls because users can still query rows available to the semantic model.Micro

### `q_264277f4e59c695252614ca55facb9d8`

- node: `report_design`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric workspace.You need to create two reports that meet the following requirements:Report1: Optimized for printing and can be delivered to users via a scheduled email subscription Report2: Optimized for dynamic user interactivity Which format should you use for each report? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The scenario is asking for a way to use a print-ready subscribed format for Report1 and an interactive exploration format for Report2. Read the completed answer mapping as Report1 = Power BI paginated report (.rdl); Report2 = interactive Power BI report (.pbix). The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. Paginated reports (.rdl) use fixed pages, repeatable headers, and print-oriented rendering, which suits subscriptions and document export. Interactive reports (.pbix) support slicers, cross-filtering, drill actions, and exploratory on-screen analysis. The current skills outline de

### `q_e03d564c4538c618a1f34f78d8cae76f`

- node: `table_design_load`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have two Azure SQL databases that contain the same tables and columns.For each database, you create a query that retrieves data from a table named Customers.You need to combine the Customer tables into a single table. The solution must minimize the size of the data model and support scheduled refresh in the Power BI service.What should you do? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The scenario is asking for a way to combine the Customer tables into a single table. The solution must minimize the size of the data model and support scheduled refresh in the Power BI service. Read the completed answer mapping as 1) Append Queries as New; 2) Disable loading the query to the data model.Merge joins columns by key and would change the width of the result rather than combine same-schema records into one table. Append as New stacks the two same-schema Customers query results into a separate combined query. Disabling load for the staging queries avoids storing duplicate copies while leaving the combined query refreshable. The current skills outline describes this compe

### `q_116d9fc5fec8ed2fd7ac18a48a151cdf`

- node: `relationships`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to create a relationship in the semantic model for RLS.What should you do? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Cardinality: One-to-many; Table on the many side: OrdersRelationship typeOne-to-manyRelated tableOrders tableWhat determines the answer is the need to configure a relationship that propagates the RLS filter from the lookup table to Orders. Cardinality describes uniqueness on each side of a relationship; cross-filter direction controls how filters travel. Both settings must match the model grain or totals and security filtering can become unreliable. The supported result is Cardinality: One-to-many; Table on the many side: Orders. The opposite cardinality or unnecessary bidirectional filtering can duplicate results, block propagation, or create ambiguity rather than solve the state

### `q_d57476351c7506dbde81d8b8a38f0c02`

- node: `data_profiling_cleaning`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are profiling data by using Power Query Editor.You have a table that contains a column named column1. Column statistics and Value distribution for column1 are shown in the following exhibit.

Explanation excerpt:

xplanation:Column profile and column distribution expose value frequency, distinct and unique counts, errors, empty values, and statistics for the selected field. Those diagnostics answer a data-quality question without changing the source values. Use the selections preserved in the answer exhibit as the supported configuration. What determines the answer is the need to interpret the Column statistics and Value distribution shown for Column1. A transformation that replaces, removes, or filters values would change the data before the analyst has quantified the problem; profiling is the diagnostic step. This rationale is anchored to the PL-300 objective" Evaluate data, including data statistic

### `q_3678e46db1cb6a8c570240e0d18a5eb2`

- node: `model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the Power BI data model shown in the following exhibit.Select the appropriate yes or no.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. Begin with the scenario statement that you have the power bi data model shown in the following exhibit. select the appropriate yes or no. The opposite cardinality or unnecessary bidirectional filtering can duplicate results, block propagation, or create ambiguity rather than solve the stated model path. A lookup-to-fact design normally uses one-to-many cardinality and single-direction filtering from the unique key to the repeating key. That creates predictable propagation and avoids an unnecessary ambiguous filter path. In Microsoft ' s current exam outline, the corresponding objective is " Define a relationship ' s

### `q_67db0417da160643a2eef85db0840c18`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Microsoft Excel spreadsheet that contains the data shown in the following table.You plan to build a data model for a Power BI report.You need to prepare the data so that it is available to the model in the format shown in the following table.Which three actions should you perform in sequence in Power Query Editor? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:The required outcome is to prepare the data so that it is available to the model in the format shown in the following table. The completed mapping shown in the answer area is correct. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. This is a shaping operation in Power Query. Performing it in the applied steps produces correctly typed, named, and structured columns before loading, which keeps report and model logic focused on analysis. The current skills outline describes this competency as " Create and transform columns " .Microsoft Learn reference: https://learn.microsoft.com

### `q_269e813e5001c104908bb43add4010e2`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You use Power Query Editor to preview the data shown in the following exhibit.

Explanation excerpt:

xplanation:The M transformation belongs in the query pipeline, where source values can be cleaned, split, filled, renamed, or typed consistently. A report visual or DAX measure would operate too late in the process. Use the selections preserved in the answer exhibit as the supported configuration. The relevant context is that you use power query editor to preview the data shown in the following exhibit. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. This rationale is anchored to the PL-300 objective " Create and transform columns " . This keeps the query output reproducible at refresh a

### `q_062a66cc07788c6bed1c0e8b19f56ce2`

- node: `transformations`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You create a Power BI semantic model that contains the table shown in the following exhibit.You need to make the table available as an organizational data type In Microsoft Excel.How should you configure the properties of the table? To answer select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The selections in the retained answer exhibit are the verified configuration. An organizational data type requires a featured table with a key column and a row label. Those table properties give Excel a unique lookup field and the human-readable value it should display. What determines the answer is the need to make the table available as an organizational data type In Microsoft Excel. Changing a visual alone does not assign semantic meaning to a field, and changing the underlying values is unnecessary when a model property supplies the required behavior. For exam alignment, this is assessed under " Configure table and column properties " in the current study guide.Microsoft Learn

### `q_f91c460542ff1a2504c47f1c472d04cc`

- node: `storage_mode_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You plan to create the Power BI model shown in the exhibit.The data has the following refresh requirements:; Customer must be refreshed daily.; Date must be refreshed once every three years.; Sales must be refreshed in near real time.; SalesAggregate must be refreshed once per week.You need to select the storage modes for the tables. The solution must meet the following requirements:

Explanation excerpt:

xplanation:The completed mapping shown in the answer area is correct. The required outcome is to select the storage modes for the tables. The solution must meet the following requirements. Storage mode is a model design choice. An Import table cannot be switched back to DirectQuery in place; it must be reconnected or re-added using DirectQuery when the source and model support that mode. This directly matches the current study- guide objective " Choose between DirectLake, DirectQuery, and Import " . Storage mode cannot always be toggled in place; reconnecting the table in the required mode is different from changing a display or refresh setting.Microsoft Learn reference: https://learn.micros

### `q_cfca3f0c5e14a492465982fa6cf82ca3`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are using Microsoft Power BI Desktop to profile data in Power Query Editor. Table data is displayed as shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. Begin with the scenario statement that you are using microsoft power bi desktop to profile data in power query editor. table data is displayed as shown in the following exhibit. use the drop-down menus to select. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. Power Query should resolve this requirement before the data enters the semantic model. The chosen transformation preserves the required rows and grain while converting the source layout into an analysis-ready table. In Microsoft ' s current exam outline, t

### `q_9c5de3f15ca963657332dcd48565d41d`

- node: `gateway_refresh`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a semantic model named Model1 that will be used to support reports viewed in the Power BI service.Model1 contains data from the following sources:An Azure SQL database that is accessible only via a private endpointA Microsoft Excel file stored in Microsoft SharePoint OnlineA Microsoft SQL Server database in a private datacenterYou need to publish Model1 and schedule the model to refresh 12 times a days.How many data sources require a data gateway, and which license mode will the workspace require to support the scheduled refresh? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. The key constraint is to publish Model1 and schedule the model to refresh 12 times a days. A broader role would grant unnecessary authoring or administration, while Viewer cannot create or publish workspace content. Power BI workspace roles separate viewing, authoring, publishing, and administration. The correct assignment follows least privilege: give the user the capability stated in the scenario without also granting content or access-management rights. In Microsoft ' s current exam outline, the corresponding objective is " Identify when a gateway is required " .This keeps service access and operational behavior 

### `q_c66fabb02f98c46e4b0997e35116de35`

- node: `relationships`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are creating a Microsoft Power BI model that has two tables named CityData and Sales. CityData contains only the data shown in the following table.Sales contains only the data shown in the following table.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Read the completed answer mapping as 1) Yes; 2) Yes; 3) No. The case is framed around this condition: you are creating a microsoft power bi model that has two tables named citydata and sales. citydata contains only the data shown in the following table. sales contains only the data. A lookup-to-fact design normally uses one- to-many cardinality and single-direction filtering from the unique key to the repeating key. That creates predictable propagation and avoids an unnecessary ambiguous filter path. This directly matches the current study-guide objective " Define a relationship ' s cardinality and cross-filter direction " . The opposite cardinality or unnecessary bidirectional fi

### `q_6493be77bf724627e20f5ab9542478c8`

- node: `bookmarks_navigation`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to create a Power BI report. The first page of the report must contain the following two views:*Sales By Postal Code*Sales by MonthBoth views must display a slicer to select a value for a field named Chain.The Sales By Postal Code view must display a map visual as shown in the following exhibit.The Sales By Month view must display a column chart visual as shown in the following exhibit.Users must be able to switch between the views by using buttons on the report page. The selected Chain field must be maintained when switching between views.What is the minimum number of bookmarks required, and which property should you apply to each bookmark? To answer, select the appropriate options

Explanation excerpt:

xplanation:The scenario is asking for a way to create a Power BI report. The first page of the report must contain the following two views: *Sales By Postal Code *Sales by Month Both views must display a slicer. Read the completed answer mapping as 1) 2; 2) Display. The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. A sound report design pairs the user task with the visual ' s strengths, then configures fields and interactions so selections, drill actions, and filtering behave exactly as the scenario requires. The current skills outline describes this competency as " Configure bookmarks " .Microsoft

### `q_c88aebdd9890e891f32d7cc5dba59572`

- node: `calculated_columns_tables`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI model that contains a table named Sales. Sales has the following three measures:A measure named Total Sales Last Year that displays the sales from the previous calendar year. The current value is 32.89 million.A measure named Total Sales This Year that displays the sales from the current calendar year. The current value is 11.69 million.A measure named Total Sales Difference that uses a DAX formula of Sales[Last Year] - Sales[This Year] .You need to create the following visualization.How should you configure the visualization? To answer, drag the appropriate measures to the correct fields.Each value may be used once, more than once, or not at all. You may need to drag the

Explanation excerpt:

xplanation:Measures are evaluated in the current filter context, whereas calculated columns are stored at refresh. The selected DAX must therefore return the requested result at the correct grain without materializing unnecessary model data. The key constraint is to create the following visualization. The retained answer-area mapping contains the correct selections. The relevant current PL-300 study-guide bullet is " Create single aggregation measures " . An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. It also preserves predictable filter context and aggregation behavior whe

### `q_53360c6113352230db611cc44aaef49d`

- node: `relationships`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the Power BI data model shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The relevant context is that you have the power bi data model shown in the following exhibit. use the drop- down menus to select the answer choice that completes each statement based on the information presented.Cardinality describes uniqueness on each side of a relationship; cross-filter direction controls how filters travel. Both settings must match the model grain or totals and security filtering can become unreliable. Use the selections preserved in the answer exhibit as the supported configuration. The opposite cardinality or unnecessary bidirectional filtering can duplicate results, block propagation, or create ambiguity rather than solve the stated model path. Microsoft lis

### `q_5d8c71b6c4edd14a36b1dc18ad4ff23d`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Microsoft Power BI data model that contains three tables named Sales, Product, and Date.The Sales table has an existing measure named [Total Sales] that sums the total sales from the Sales table.You need to write a calculation that returns the percentage of total sales that a selected ProductCategoryName value represents. The calculation must respect any slicers on ProductCategoryName and must show the percentage of visible total sales. For example, if there are four ProductCategoryName values, and a user filters one out, a table showing ProductCategoryName and the calculation must sum up to 100 percent.How should you complete the calculation? To answer, drag the appropriate value

Explanation excerpt:

xplanation:DAX calculations depend on evaluation context. Aggregators, iterators, and filter-modifying functions must be combined so the expression evaluates the intended rows while retaining or replacing filters only where required. Use the selections preserved in the answer exhibit as the supported configuration. The deciding requirement in this question is to write a calculation that returns the percentage of total sales that a selected ProductCategoryName value represents. The calculation must respect any slicers. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. This rati

### `q_f57d785f96166b1027f5e4d9d003924f`

- node: `analytics_features`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a table that contains the following three columns:CityTotal SalesOccupationYou need to create a key influencers visualization as shown in the exhibit.How should you configure the visualization? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Read the completed answer mapping as 1) Total Sales; 2) Occupation; 3) City. The scenario is asking for a way to create a key influencers visualization as shown in the exhibit. Visual selection follows the analytical question: line charts show change over time, bars compare categories, scatter charts expose relationships and outliers, KPIs track progress against a target, and AI visuals explain likely drivers. This directly matches the current study-guide objective " Use AI visuals " . The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. The result remains understandable to report consumers

### `q_c9719a54aa6b0bcf49f6b31274ad788c`

- node: `table_design_load`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a query named All Sales that imports sales data into a Power BI model.You plan to create a star schema by separating columns into separate queries and performing further transformations. The solution must meet the following requirements:; Use All Sales as the source for three other queries named Sales Fact Product Dimension, and Customer Dimension.; Minimize maintenance effort.What should you do to create the Sales Fact query, and for which query should you clear Enable load? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:A star schema separates descriptive dimensions from event-level facts. Keeping the fact grain and relationship keys aligned supports correct aggregation and generally produces simpler, more efficient report queries. Use the selections preserved in the answer exhibit as the supported configuration. The relevant context is that the solution must meet the following requirements:; Use All Sales as the source for three other queries named Sales Fact Product Dimension, and Customer Dimension.; Minimize maintenance effort. Combining descriptive attributes and transactions at mixed grains makes keys and aggregation less predictable than a dimension-to-fact star design. This rationale is a

### `q_63530cef21694b7b38a1052b3b0ffb3a`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You receive revenue data that must be included in Microsoft Power BI reports.You perform an initial load of the data from a Microsoft Excel source as shown in the following exhibit.You plan to create several visuals from the data, including a visual that shows revenue split by year and product.You need to transform the data to ensure that you can build the visuals. The solution must ensure that the columns are named appropriately for the data that they contain.Which three actions should you perform in sequence? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:Read the completed answer mapping as promote the first row to headers; select Department and Product and unpivot the other columns; rename Attribute to Year and Value to Revenue. The required outcome is to transform the data to ensure that you can build the visuals. The solution must ensure that the columns are named appropriately for the data that they contain. Unpivot converts repeated columns into Attribute and Value rows while preserving the identifier columns. This normalizes a wide source so one measure column can be filtered, grouped, and charted consistently. This directly matches the current study-guide objective " Pivot, unpivot, and transpose data " . Pivoting makes a t

### `q_91f8de97c2337fe0fff3328b9651d2ce`

- node: `calculated_columns_tables`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI semantic model that contains two tables named Sales and Forecast. Both tables contain a date column.You need to create a calculated table that will cover the range of dates in both tables.How should you complete the DAX expression? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Measures are evaluated in the current filter context, whereas calculated columns are stored at refresh. The selected DAX must therefore return the requested result at the correct grain without materializing unnecessary model data. Use the selections preserved in the answer exhibit as the supported configuration. The deciding requirement in this question is to create a calculated table that will cover the range of dates in both tables. A measure would not create the persistent row-level field or table needed for sorting, categorization, relationships, or reuse in the model. This rationale is anchored to the PL-300 objective " Create calculated tables or columns " .Microsoft Learn r

### `q_5d049117e904bf72be3a36ef89f61115`

- node: `model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are using Performance analyzer to analyze the performance of a visual in a Power BI report:You need to identify the following log information: The time spent to retrieve data from a source The time required to wait for other visuals to completeWhich task categories should you review? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to identify the following log information: The time spent to retrieve data from a source The time required to wait for other visuals to complete. Performance Analyzer records how long each visual spends on its DAX query, display, and other processing. DAX query view can then run and inspect a copied query to isolate the measure responsible for slow execution. Use the selections preserved in the answer exhibit as the supported configuration. Guessing from total page time does not isolate the slow visual or measure; the diagnostic must separate DAX query, visual display, and other processing duration.Microsoft lists this skill in the current PL

### `q_92fefb48e3bd4f3c429f204a09d7a84e`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You use Power Query Editor to preview customer feedback data.You need to use AI Insights to add a column of enhanced data based on the customer feedback. The solution must identify the following:; What the customers most often provide feedback about; Whether the customers like your company's product; The language of the feedbackWhich AI Insights service should you use for each output? To answer, drag the appropriate services to the correct outputs. Each service may be used once, more than once. or not at all. You may need to drag the split bar between panes or scroll to view content.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. The scenario is asking for a way to apply AI Insights services that extract recurring topics, sentiment, and language from customer feedback. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. This is a shaping operation in Power Query. Performing it in the applied steps produces correctly typed, named, and structured columns before loading, which keeps report and model logic focused on analysis. In Microsoft ' s current exam outline, the corresponding objective is " Create and transform columns " . This keeps the 

### `q_f16877455104621296e90acf41e6d204`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You a-e using Power BI Desktop 10 profile data in Power Query Editor.You need to review the percentage of errors and the maximum value of each column.Which options should you use in Power Query Editor? To answer, drag the appropriate options to the correct requirements. Each option may be used once, more than once, or not at all. You may need to drag the split bar between panes or scroll to view content.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to review the percentage of errors and the maximum value of each column. The selections in the retained answer exhibit are the verified configuration. This is a shaping operation in Power Query. Performing it in the applied steps produces correctly typed, named, and structured columns before loading, which keeps report and model logic focused on analysis. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. The current PL-300 study guide places this under the objective " Evaluate data, including data statistics and column properties " .Microso

### `q_9eb9e337a1332be3fb8de955d2a9b9fc`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Microsoft Excel workbook that contains two sheets named Sheet1 and Sheet2. Sheet1 contains the following table named Table1.Sheet2 contains the following table named Table2.You need to use Power Query Editor to combine the products from Table1 and Table2 into the following table that has one column containing no duplicate values.Which three actions should you perform in sequence? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:What determines the answer is the need to use Power Query Editor to combine the products from Table1 and Table2 into the following table that has one column containing no duplicate values. The selections in the retained answer exhibit are the verified configuration. The M transformation belongs in the query pipeline, where source values can be cleaned, split, filled, renamed, or typed consistently. A report visual or DAX measure would operate too late in the process. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. The current PL-300 study guide places this under the objective 

### `q_74a846bea9ba05505c855c9aba2d96d4`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a table that contains a column named Phone. The following is a sample of the data in the Phone column.You need to add a new column that contains the data in the format of nnn-nnn-nnnn.How should you complete the Query Editor formula? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The required outcome is to add a new column that contains the data in the format of nnn-nnn-nnnn. The completed mapping shown in the answer area is correct. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. This is a shaping operation in Power Query. Performing it in the applied steps produces correctly typed, named, and structured columns before loading, which keeps report and model logic focused on analysis. The current skills outline describes this competency as " Create and transform columns " . This keeps the query output reproducible at refresh and leaves the semantic mode

### `q_fc9cbb976b7b96126bbade8543ed4acf`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI semantic model that contains the data sources shown in the following table.You need to configure the privacy levels of the data sources.What should you configure (01 each data source? To answer, select (he appropriate options in the answer area.NOTE: Each correct answer is worth one point.

Explanation excerpt:

xplanation:The selections in the retained answer exhibit are the verified configuration. This is a shaping operation in Power Query. Performing it in the applied steps produces correctly typed, named, and structured columns before loading, which keeps report and model logic focused on analysis. The deciding requirement in this question is to configure the privacy levels of the data sources. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. For exam alignment, this is assessed under " Create and transform columns " in the current study guide. This keeps the query output reproducible at refr

### `q_4860d0fbc54f64bcb685e13a05e0a2d2`

- node: `(unmapped)`
- flags: multi_select, explanation_noise
- options: yes · answer: yes

You plan to use Power BI Desktop optimized for Power BI Report Server to create a report. The report will be published to Power BI Report Server.You need to ensure that all the visualization in the report can be consumed by users.Which two types of visualizations should you exclude from the report? Each correct answer presents part of the solution.NOTE: Each correct selection is worth one point.

Explanation excerpt:

The technical decision turns on how to ensure that all the visualization in the report can be consumed by users. A sound report design pairs the user task with the visual ' s strengths, then configures fields and interactions so selections, drill actions, and filtering behave exactly as the scenario requires. The supported selection is D (Breadcrumbs); E (R visuals). The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. Microsoft lists this skill in the current PL-300 outline as " Select an appropriate visual " . The result remains understandable to report consumers and responds correctly to the intera

### `q_1e072c6e366fb426476a1ea09bfbe2a3`

- node: `date_table`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to calculate the last day of the month in the balance sheet data to ensure that you can relate the balance sheet data to the Date table. Which type of calculation and which formula should you use? To answer, select the appropriate options in the answer area. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Calculation type: Power Query custom column; Formula: Date.EndOfMonth(#date([Year], [Month] , 1)) Type of calculation An M custom column Formula Date.EndOfMonth(#date([Year], [Month] , 1)) Date.EndOfMonth returns the last date in the month containing its input date. Building the date from the Year and Month fields in a Power Query custom column therefore creates the exact month-end key required for the relationship. The supported result is Calculation type: Power Query custom column; Formula: Date.EndOfMonth(#date([Year], [Month] , 1)). What determines the answer is the need to calculate the last day of each balance-sheet month so the rows can relate to the Date table. A DAX measu

### `q_7d0a505b083ab4f379627564e2d91f39`

- node: `model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You build a report about warehouse inventory data. The semantic model has more than 10 million product records from 200 warehouses worldwide. You have a table named Products that contains the columns shown in the following table.Warehouse managers report that it is difficult to use the report because the report uses only the product name in tables and visuals. The product name is contained within the ProductDescription column and is always the fourth value.You need to modify the report to support the warehouse managers requirement to explore inventory levels at different levels of the product hierarchy. The solution must minimize the model size.Which three actions should you perform in seque

Explanation excerpt:

xplanation:The technical decision turns on how to modify the report to support the warehouse managers requirement to explore inventory levels at different levels of the product hierarchy. Import-model reduction should remove unused data, lower avoidable cardinality, or aggregate only to the required analytical grain. The selected change preserves every field, row, and precision requirement stated in the question. Use the selections preserved in the answer exhibit as the supported configuration. A proposed optimization is invalid if it drops required columns, removes needed transaction detail, or lowers numeric precision contrary to the scenario.Microsoft lists this skill in the current PL-30

### `q_5fe2ba33fa2c70ba113baf8b40769c7a`

- node: `workspaces_apps`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You open the Power BI service as shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Workspace access is role based. Viewer is read-only, Contributor can create and publish content, Member adds broader collaboration rights, and Admin can manage the workspace and its users. Begin with the scenario statement that you open the power bi service as shown in the following exhibit. use the drop-down menus to select the answer choice that completes each statement based on the information presented. The retained answer-area mapping contains the correct selections. The relevant current PL-300 study-guide bullet is " Apply sensitivity labels " . A broader role would grant unnecessary authoring or administration, while Viewer cannot create or publish workspace content. This k

### `q_c9224fc5af2598f374d647c4984552fb`

- node: `workspaces_apps`
- flags: has_images, needs_vision, interactive_item, explanation_noise, duplicate_stem
- options: no · answer: no

You publish the semantic model to the Power BI service.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The selections in the retained answer exhibit are the verified configuration. Cardinality describes uniqueness on each side of a relationship; cross-filter direction controls how filters travel. Both settings must match the model grain or totals and security filtering can become unreliable. The scenario establishes that you publish the semantic model to the power bi service. for each of the following statements, select yes if the statement is true. otherwise, select no. note: each correct selection is. The opposite cardinality or unnecessary bidirectional filtering can duplicate results, block propagation, or create ambiguity rather than solve the stated model path.For exam alignm

### `q_9c430f9e8e5b3004a50ffc22be197fcc`

- node: `time_intelligence`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a semantic model that contains a table named Sales. The table contains the following columns;; Order ID; Product ID; Sales Dote; Sales AmountYou need to create a DAX measure that will return the total sales amount for the same dates from the previous year. How should you complete the measure? To answer, select the appropriate options m the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Measures are evaluated in the current filter context, whereas calculated columns are stored at refresh. The selected DAX must therefore return the requested result at the correct grain without materializing unnecessary model data. Use the selections preserved in the answer exhibit as the supported configuration. The deciding requirement in this question is to create a DAX measure that will return the total sales amount for the same dates from the previous year. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. This rationale is anchored to the PL-300 objective " Imp

### `q_bad7efb71fbf576c221a4a1f300e89f5`

- node: `visual_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI report that contains the table visual shown in the following exhibit.

Explanation excerpt:

xplanation:The case is framed around this condition: you have a power bi report that contains the table visual shown in the following exhibit. The completed mapping shown in the answer area is correct. The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. Each Power BI visual encodes a different relationship. The field wells, filters, and formatting must preserve the intended comparison, trend, hierarchy, or composition without implying a conclusion the data does not support. The current skills outline describes this competency as " Select an appropriate visual " .The result remains understandable to r

### `q_c07a14a8e5fcd0275ab25968f1bfe5f1`

- node: `visual_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to create a visualization to meet the reporting requirements of the sales managers.How should you create the visualization? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Each Power BI visual encodes a different relationship. The field wells, filters, and formatting must preserve the intended comparison, trend, hierarchy, or composition without implying a conclusion the data does not support. The correct entries in the retained answer area are KPI visual; Indicator = Sales[sales_amount]; Trend axis = Date[month] ; Target goal = Targets[sales_target]. The deciding requirement in this question is to create a visualization to meet the reporting requirements of the sales managers. The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. This rationale is anchored to

### `q_9baeedc57f19cb73e173d8ebfbc20e53`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You view a query named Transactions as shown in the following exhibit.The query gets CSV files from a folder.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Power Query should resolve this requirement before the data enters the semantic model. The chosen transformation preserves the required rows and grain while converting the source layout into an analysis- ready table. Begin with the scenario statement that you view a query named transactions as shown in the following exhibit. the query gets csv files from a folder. use the drop-down menus to select the answer choice that completes. The verified mapping records 1) 9; 2) 10. The relevant current PL-300 study-guide bullet is " Create and transform columns " . A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query resul

### `q_dd3264a626c53c8d2221a2107b77ebb5`

- node: `calculated_columns_tables`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI semantic model that contains a table named Opportunity.The Opportunity table contains a column named QualificationThe Qualification column contains values between 0 and VYou need to build a new measure to score the opportunities on a scale of low, medium, and high.How should you complete the DAX formula? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to build a new measure to score the opportunities on a scale of low, medium, and high. The verified expression produces the requested scalar result under report filtering. It uses model relationships and DAX context semantics instead of shifting a dynamic calculation into a static source or calculated column. Use the selections preserved in the answer exhibit as the supported configuration. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. Microsoft lists this skill in the current PL-300 outline as " Create single aggregation m

### `q_9aa17e1e45c7b75d59d2d102b43f68ba`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have two CSV files named Products and Categories.The Products file contains the following columns:ProductIDProductNameSupplierIDCategoryIDThe Categories file contains the following columns:CategoryIDCategoryNameCategoryDescriptionFrom Power BI Desktop, you import the files into Power Query Editor.You need to create a Power BI semantic model that will contain a single table named Product. The Product will table includes the following columns:ProductIDProductNameSupplierIDCategoryIDCategoryNameCategoryDescriptionHow should you combine the queries, and what should you do on the Categories query? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is wor

Explanation excerpt:

xplanation:The key constraint is to create a Power BI semantic model that will contain a single table named Product. The Product will table includes the following columns: ProductID ProductName SupplierID. The completed mapping shown in the answer area is correct. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. The M transformation belongs in the query pipeline, where source values can be cleaned, split, filled, renamed, or typed consistently. A report visual or DAX measure would operate too late in the process. The current skills outline describes this competency as " Create and transfo

### `q_8eafebb32039cf28ca27195088947f73`

- node: `model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the Performance analyzer results shown in the following exhibit.

Explanation excerpt:

xplanation:The selections in the retained answer exhibit are the verified configuration. Performance Analyzer records how long each visual spends on its DAX query, display, and other processing. DAX query view can then run and inspect a copied query to isolate the measure responsible for slow execution. The scenario establishes that you have the performance analyzer results shown in the following exhibit. Guessing from total page time does not isolate the slow visual or measure; the diagnostic must separate DAX query, visual display, and other processing duration. For exam alignment, this is assessed under " Identify poorly performing measures, relationships, and visuals by using Performance

### `q_0cecbc22db318416e74e66c669b37adc`

- node: `date_table`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI model that contains the following data.The Date table relates to the Sales table by using the Date columns.You need to create a calculated table that will contain the following:

Explanation excerpt:

xplanation:A dedicated, contiguous date table supports month, quarter, and year analysis consistently. Marking it as a date table tells Power BI which column represents the model ' s canonical dates. Use the selections preserved in the answer exhibit as the supported configuration. What determines the answer is the need to create the calculated table requested from the Date and Sales model shown in the exhibit. A text month or an incomplete date column cannot supply a reliable chronological hierarchy or the contiguous dates expected by time- intelligence calculations. This rationale is anchored to the PL-300 objective " Create a common date table " .It also preserves predictable filter conte

### `q_de1b1c93f5539abb4cfc721a8990453e`

- node: `storage_mode_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI semantic model that contains the following tables.All the tables use the same data source.You need to reduce the number of limited relationships in the model by changing the storage mode of certain tables. The solution must NOT affect the latency of the data.Which storage mode should you select for the Customer and Geography tables? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Storage mode is a model design choice. An Import table cannot be switched back to DirectQuery in place; it must be reconnected or re-added using DirectQuery when the source and model support that mode. Use the selections preserved in the answer exhibit as the supported configuration. What determines the answer is the need to reduce the number of limited relationships in the model by changing the storage mode of certain tables. The solution must NOT affect the latency of the data. Storage mode cannot always be toggled in place; reconnecting the table in the required mode is different from changing a display or refresh setting. This rationale is anchored to the PL-300 objective " Ch

### `q_b93e181112797e950e95bb756593b315`

- node: `time_intelligence`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI report that contains a measure named Total Sales.You need to create a new measure that will return the sum of Total Sates for a year up to a selected date. How should you complete the DAX expression? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:TOTALYTD([Total Sales], ' Date ' [Date])Configure the answer as follows: TOTALYTD([Total Sales], ' Date ' [Date]). The scenario is asking for a way to create a new measure that will return the sum of Total Sates for a year up to a selected date. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. DAX calculations depend on evaluation context. Aggregators, iterators, and filter-modifying functions must be combined so the expression evaluates the intended rows while retaining or replacing filters only where required. In Microsoft ' s current exam outline, the correspond

### `q_23a391bea581824f5deb603396c4b792`

- node: `distribution`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI workspace that contains a single-page report named Sales.You need to add all the visuals from Sales to a dashboard. The solution must ensure that additional visuals added to the page are added automatically to the dashboard.Which three actions should you perform in sequence? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:The verified mapping records Select sales report. The required outcome is to add all the visuals from Sales to a dashboard. The solution must ensure that additional visuals added to the page are added automatically to the dashboard. A broader role would grant unnecessary authoring or administration, while Viewer cannot create or publish workspace content. Workspace access is role based. Viewer is read-only, Contributor can create and publish content, Member adds broader collaboration rights, and Admin can manage the workspace and its users. In Microsoft ' s current exam outline, the corresponding objective is " Create dashboards " . This keeps service access and operational behavi

### `q_8f65750609bde07b0f4591ab24392ff0`

- node: `transformations`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

Exhibit:You need to create a report that meets the requirements:; Visualizes the Sales value over a period of years and months; Adds a Slicer for the month; Adds a Slicer for the yearWhich three actions Should you perform in sequence?

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. The required outcome is to create a report that meets the requirements:; Visualizes the Sales value over a period of years and months; Adds a Slicer for the month; Adds a Slicer for the year. The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. Each Power BI visual encodes a different relationship. The field wells, filters, and formatting must preserve the intended comparison, trend, hierarchy, or composition without implying a conclusion the data does not support. In Microsoft ' s current exam outline, the corresponding obje

### `q_21e97ae354a27cd59e877551b8a04739`

- node: `time_intelligence`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are enhancing a Power BI model that has DAX calculations.You need to create a measure that returns the year-to-date total sales from the same date of the previous calendar year.Which DAX functions should you use? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:DAX calculations depend on evaluation context. Aggregators, iterators, and filter-modifying functions must be combined so the expression evaluates the intended rows while retaining or replacing filters only where required. The key constraint is to create a measure that returns the year-to-date total sales from the same date of the previous calendar year. The retained answer-area mapping contains the correct selections. The relevant current PL-300 study-guide bullet is " Implement time intelligence measures " . An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. It als

### `q_6afd688fd385027d45a731f0937f064b`

- node: `storage_mode_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You plan to create a Power BI semantic model named Model1 that will contain data from an Azure SQL database. Model! will have the following tables.You create DimDate and DimProduct by using Import storage mode.You need to configure the storage mode for each remaining table. The solution must meet the following requirements:; The data in FactSales must be available within five minutes of being available in the source data.; The query response time for reports connected to the model must be minimized.Which storage mode should you configure for each table? To answer, select the appropriate options in the answer area. NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Storage mode is a model design choice. An Import table cannot be switched back to DirectQuery in place; it must be reconnected or re-added using DirectQuery when the source and model support that mode. The key constraint is to configure the storage mode for each remaining table. The retained answer-area mapping contains the correct selections. The relevant current PL-300 study-guide bullet is " Choose between DirectLake, DirectQuery, and Import " . Storage mode cannot always be toggled in place; reconnecting the table in the required mode is different from changing a display or refresh setting. The chosen mode therefore satisfies both source behavior and report freshness without i

### `q_031122152334af3a6078da51b144d8fe`

- node: `model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI report named Orders that supports the following analysis:; Total sales over time; The count of orders over time; New and repeat customer countsThe data model size is nearing the limit for a semantic model in shared capacity. The model view for the semantic model is shown in the following exhibit.

Explanation excerpt:

xplanation:Import-model reduction should remove unused data, lower avoidable cardinality, or aggregate only to the required analytical grain. The selected change preserves every field, row, and precision requirement stated in the question. Use the selections preserved in the answer exhibit as the supported configuration. The relevant context is that you have a power bi report named orders that supports the following analysis:; total sales over time; the count of orders over time; new and repeat customer counts the data model. A proposed optimization is invalid if it drops required columns, removes needed transaction detail, or lowers numeric precision contrary to the scenario. This rationale

### `q_bfc62fc040264e3fa4f22e98a36f595b`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You attempt to use power Query Editor to create a custom column and receive the error message shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The case is framed around this condition: you attempt to use power query editor to create a custom column and receive the error message shown in the following exhibit. use the drop-down menus to select the answer choice. The completed mapping shown in the answer area is correct. Removing error rows can conceal the symptom but does not correct an invalid path, credential, conversion, or source value that caused the refresh failure. Power Query errors should be diagnosed from the failing source or transformation step. File location, credentials, data types, and row-level conversion errors have different causes, so the selected action addresses the error described in the question rat

### `q_77df5d69f6faa034dfd0426d04d20878`

- node: `rls_security`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Fabric tenant that hosts the semantic models shown in the following table.You have the following requirements:The export of reports that contain Personally Identifiable Information (PII) must be prevented.Data used for financial decisions must be reviewed and approved before use.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The scenario is asking for a way to Data used for financial decisions must be reviewed and approved before use. The completed mapping shown in the answer area is correct. Visual formatting or RLS can limit views but does not attach the information-classification and downstream handling signal supplied by a sensitivity label. Sensitivity labels and related classifications communicate handling requirements on Power BI items with minimal visual redesign. They are intended for identifying and governing sensitive business information.The current skills outline describes this competency as " Apply sensitivity labels " . This keeps service access and operational behavior within the scope

### `q_14fa68ff235b3c94068e5f732163807a`

- node: `rls_security`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the Power BI data model shown in the following exhibit.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. Begin with the scenario statement that you have the power bi data model shown in the following exhibit. The opposite cardinality or unnecessary bidirectional filtering can duplicate results, block propagation, or create ambiguity rather than solve the stated model path. The relationship must carry filters from the descriptive table to the transaction table through matching keys. Bidirectional filtering is reserved for a demonstrated need because it can introduce multiple active paths. In Microsoft ' s current exam outline, the corresponding objective is " Define a relationship ' s cardinality and cross-filter direct

### `q_9f4633873b0c8c0a2a040da7bd496d16`

- node: `data_profiling_cleaning`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI semantic model.You discover that he semantic model contains values that display as errors.You need to use data profiling feature in Power Query to preview the date and identify the issues.What should you select to gain into the number of errors in the model, and what should you select to resolve the errors? To answer, select the appropriate options in the answer area.NOTE: Each correct answer is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to use data profiling feature in Power Query to preview the date and identify the issues. The selections in the retained answer exhibit are the verified configuration. Column profile and column distribution expose value frequency, distinct and unique counts, errors, empty values, and statistics for the selected field. Those diagnostics answer a data-quality question without changing the source values. A transformation that replaces, removes, or filters values would change the data before the analyst has quantified the problem; profiling is the diagnostic step. The current PL-300 study guide places this under the objective " Resolve data impor

### `q_13a987ef9a814286f0d2180baecc80ac`

- node: `visual_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You need to create a KPI visualization to meet the reporting requirements of the sales managers.How should you create the visualization? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:A sound report design pairs the user task with the visual ' s strengths, then configures fields and interactions so selections, drill actions, and filtering behave exactly as the scenario requires. The required outcome is to create a KPI visualization to meet the reporting requirements of the sales managers. The retained answer-area mapping contains the correct selections. The relevant current PL-300 study-guide bullet is " Select an appropriate visual " . The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. The result remains understandable to report consumers and responds correctly to the

### `q_ed20a5dbc455706ba41527c6bd5e4920`

- node: `visual_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You plan to use Power BI to create a quarterly profit report that meets the following requirements:; Emphasizes the percentage of total profits contributed by each product category in dollars and as a percentage; Compares profit margins across sales regionsWhich type of visual should you use for each requirement? To answer, drag the appropriate visuals to the correct requirements. Each visual may be used once, more than once, or not at all. You may need to drag the split bar between panes or scroll to view content.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The selections in the retained answer exhibit are the verified configuration. Each Power BI visual encodes a different relationship. The field wells, filters, and formatting must preserve the intended comparison, trend, hierarchy, or composition without implying a conclusion the data does not support. The scenario establishes that you plan to use Power BI to create a quarterly profit report that meets the following requirements:; Emphasizes the percentage of total profits contributed by each product category in dollars. The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. For exam alignment

### `q_90e3fbfec14584b2bc915e23fca1cfea`

- node: `table_design_load`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a folder of monthly transaction extracts.You plan to create a report to analyze the transaction data.You receive the following email message: " Hi. I ' ve put 24 files of monthly transaction data onto the shared drive. File Transactions201901.csv through Transactions201912.csv have the latest set of columns, but files Transactions201801.csv to Transactions201812.csv have an older layout without the extra fields needed for analysis. Each file contains 10 to 50 transactions. " You get data from the folder and select Combine & Load. The Combine Files dialog box is shown in the exhibit.For each of the following statements, select Yes if the statement is true. Otherwise, select No.NOTE: 

Explanation excerpt:

xplanation:The verified mapping records 1) Yes; 2) Yes; 3) Yes. Begin with the scenario statement that you plan to create a report to analyze the transaction data. Merge joins columns by key and would change the width of the result rather than combine same-schema records into one table. Append combines rows from structurally compatible queries. It is suitable when several files or tables represent the same type of record and need to become one fact set. In Microsoft ' s current exam outline, the corresponding objective is " Select appropriate column data types " . This keeps the query output reproducible at refresh and leaves the semantic model with the grain and schema required by the repor

### `q_703cf9e674cba8158e5342c8df9bb0e5`

- node: `relationships`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a semantic model in import mode that contains the model shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The case is framed around this condition: you have a semantic model in import mode that contains the model shown in the following exhibit. use the drop-down menus to select the answer choice that completes each statement based. The completed mapping shown in the answer area is correct. Storage mode cannot always be toggled in place; reconnecting the table in the required mode is different from changing a display or refresh setting. Storage mode is a model design choice. An Import table cannot be switched back to DirectQuery in place; it must be reconnected or re-added using DirectQuery when the source and model support that mode.The current skills outline describes this competency

### `q_efe8d7c1c0a52196915f0124412f234d`

- node: `workspaces_apps`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have the data lineage shown in the following exhibit.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The case is framed around this condition: you have the data lineage shown in the following exhibit. use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic. Read the completed answer mapping as the CONTOSO semantic model is consumed directly by the CONTOSO BIKES report; the Realtime dashboard depends on three semantic models. A broader role would grant unnecessary authoring or administration, while Viewer cannot create or publish workspace content. Workspace access is role based. Viewer is read-only, Contributor can create and publish content, Member adds broader collaboration rights, and Admin can manage 

### `q_8d67bae66e672d0251910be7368bfe94`

- node: `visual_selection`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You use Power BI Desktop to create a Power BI data model and a blank report. You need to add the Word Cloud visual shown in the following exhibit to the report.The solution must minimize development effortWhich three actions should you perform in sequence? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:The retained answer-area mapping contains the correct selections. The key constraint is to add the Word Cloud visual shown in the following exhibit to the report. The solution must minimize development effort.The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. A sound report design pairs the user task with the visual ' s strengths, then configures fields and interactions so selections, drill actions, and filtering behave exactly as the scenario requires. In Microsoft ' s current exam outline, the corresponding objective is " Select an appropriate visual " .The result remains understandable

### `q_78a90c213a9f4df93aca30e0784da7d7`

- node: `report_design`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a Power BI report that contains a table visual with a measure named Revenue. The Revenue measure returns values within a range of 0 to S. You need to formal the visual so that the Revenue column displays a specific background color based on the value range shown in the following table.Which three actions should you perform in sequence in Power B) Desktop? To answer, move the appropriate actions from the list of actions to the answer area and arrange them in the correct order.

Explanation excerpt:

xplanation:The key constraint is to formal the visual so that the Revenue column displays a specific background color based on the value range shown in the following table. The completed mapping shown in the answer area is correct. Manual colors or an unrelated rule cannot scale with the measure values and would not provide the requested magnitude cue across all rows. Data bars encode magnitude as length, allow rapid comparison without reading every number, and can be configured to show the bar only. That meets all stated formatting requirements with one rule. The current skills outline describes this competency as " Apply conditional formatting " .Microsoft Learn reference: https://learn.mi

### `q_31c4069440f911dd04e61a8fc7503119`

- node: `distribution`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

How should you distribute the reports to the board? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:Distribution method: Publish a Power BI app; Access: Grant the mail-enabled security group access to the app Grant access by Using an app Grant access to A mail-enabled security group The required outcome is to distribute the board reports without granting workspace authoring access. Use this configuration: Distribution method: Publish a Power BI app; Access: Grant the mail-enabled security group access to the app. Adding recipients as workspace members exposes the authoring environment; an app is the curated distribution boundary for consumers. A Power BI app distributes a curated selection of workspace content to defined audiences without granting those recipients workspace auth

### `q_2ad3b29a87adad889907d43aae46288e`

- node: `calculated_columns_tables`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You are modifying a Power BI model by using Power BI Desktop.You have a table named Sales that contains the following fields.You have a table named Transaction Size that contains the following data.You need to create a calculated column to classify each transaction as small, medium, or large based on the value in Sales Amount.How should you complete the code? To answer, drag the appropriate values to the correct targets. Each value may be used once, more than once, or not at all.You may need to drag the split bar between panes or scroll to view content.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The verified expression produces the requested scalar result under report filtering. It uses model relationships and DAX context semantics instead of shifting a dynamic calculation into a static source or calculated column. Use the selections preserved in the answer exhibit as the supported configuration. The technical decision turns on how to create a calculated column to classify each transaction as small, medium, or large based on the value in Sales Amount. A measure would not create the persistent row-level field or table needed for sorting, categorization, relationships, or reuse in the model. This rationale is anchored to the PL-300 objective " Create calculated tables or co

### `q_d22d7cb196cfcf454cd6c8d75cb344c3`

- node: `model_performance`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a column named UnitslnStock as shown in the following exhibit.UnitsInStock has 75 non-null values, of which 51 are unique.Use the drop-down menus to select the answer choice that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The scenario establishes that you have a column named unitslnstock as shown in the following exhibit.unitsinstock has 75 non-null values, of which 51 are unique. use the drop-down menus to select the answer choice. The selections in the retained answer exhibit are the verified configuration. Power Query should resolve this requirement before the data enters the semantic model. The chosen transformation preserves the required rows and grain while converting the source layout into an analysis-ready table. A visual, measure, or model relationship cannot repair the incoming tabular shape; those features operate after the query result has already been loaded. The current PL-300 study g

### `q_6f10c7fc22bf4cdec174dd6e23f3743e`

- node: `workspaces_apps`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a semantic model that has the permissions shown in the following exhibit.Use the drop-down menus to select the answer choice the that completes each statement based on the information presented in the graphic.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The required service action depends on whether the person must consume, build, publish, or administer content. Selecting the narrowest workspace role prevents an unrelated permission from being granted implicitly. Use the selections preserved in the answer exhibit as the supported configuration. The relevant context is that you have a semantic model that has the permissions shown in the following exhibit. use the drop-down menus to select the answer choice the that completes each statement based. A broader role would grant unnecessary authoring or administration, while Viewer cannot create or publish workspace content. This rationale is anchored to the PL-300 objective " Assign wo

### `q_ed94e1fb34fb25ccc5a920aa66003c61`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

Vou have a Power BI semantic model that contains the following table named Employees.An employee is considered active if the TermDate column for that employee contains no value.You need to create a DAX measure that will count the number of active employees.How should you complete the DAX expression? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to create a DAX measure that will count the number of active employees. The selections in the retained answer exhibit are the verified configuration. The verified expression produces the requested scalar result under report filtering. It uses model relationships and DAX context semantics instead of shifting a dynamic calculation into a static source or calculated column. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. The current PL-300 study guide places this under the objective " Create single aggregation measures " .Micros

### `q_8cdd8f3c028d068461fecbc0b712192f`

- node: `power_query_engine`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You use Power Query Editor to ingest data into Power BI Desktop.The total semantic model contains 250,000 rows. All the rows match the format of the data as shown in the following exhibit.You need to optimize the data model size of the table.Which type of data should you use for the Value column and the Datetime column? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:What determines the answer is the need to optimize the data model size of the table. The selections in the retained answer exhibit are the verified configuration. Import-model reduction should remove unused data, lower avoidable cardinality, or aggregate only to the required analytical grain. The selected change preserves every field, row, and precision requirement stated in the question. A proposed optimization is invalid if it drops required columns, removes needed transaction detail, or lowers numeric precision contrary to the scenario. The current PL-300 study guide places this under the objective " Improve performance by identifying and removing unnecessary rows and columns "

### `q_5cd645c68bc96072d836cc5631f1366e`

- node: `analytics_features`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

You have a semantic model that contains revenue data from the past year.You need to use anomaly detection in Power BI to show anomalies in the semantic model.What should you configure? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:A sound report design pairs the user task with the visual ' s strengths, then configures fields and interactions so selections, drill actions, and filtering behave exactly as the scenario requires. Use the selections preserved in the answer exhibit as the supported configuration. What determines the answer is the need to use anomaly detection in Power BI to show anomalies in the semantic model. The other visual or configuration choices encode a different task, lose the required interaction, or fail one of the stated display constraints. This rationale is anchored to the PL-300 objective " Detect outliers and anomalies " . The result remains understandable to report consumers and r

### `q_b13b3e80a226a04f67fb7d28ce240a9d`

- node: `dax_measures_calculate`
- flags: has_images, needs_vision, interactive_item, explanation_noise
- options: no · answer: no

Your company has affiliates who help the company acquire customers.You build a report for the affiliate managers at the company to assist them in understanding affiliate performance.The managers request a visual showing the total sales value of the latest 50 transactions for each affiliate. You have a data model that contains the following tables.You need to develop a measure to support the visual.How should you complete the DAX expression? To answer, select the appropriate options in the answer area.NOTE: Each correct selection is worth one point.

Explanation excerpt:

xplanation:The retained answer area specifies 1) CALCULATE; 2) SUM; 3) TOPN; 4) [TransactionDate]. The verified expression produces the requested scalar result under report filtering. It uses model relationships and DAX context semantics instead of shifting a dynamic calculation into a static source or calculated column. The technical decision turns on how to develop a measure to support the visual. An alternative that changes the source or creates a stored column either ignores filter context or increases model size without meeting a dynamic measure requirement. For exam alignment, this is assessed under " Create single aggregation measures " in the current study guide.Microsoft Learn refer

