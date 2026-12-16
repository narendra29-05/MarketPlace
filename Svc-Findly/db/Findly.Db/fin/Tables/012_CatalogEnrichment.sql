-- ============================================================
--  Findly Database — Catalog Enrichment
--  Script : 012_CatalogEnrichment.sql
--  Run    : after 011_RecreateUsers.sql
--
--  Rich catalog data: category grouping, listing filters
--  (deployment, company size, languages, support), media,
--  feature matrix, pricing plans and integrations.
-- ============================================================

USE [FindlyDb];
GO

IF COL_LENGTH('fin.Categories', 'GroupName') IS NULL
    ALTER TABLE [fin].[Categories] ADD [GroupName] NVARCHAR(100) NULL;
GO
IF COL_LENGTH('fin.Categories', 'Icon') IS NULL
    ALTER TABLE [fin].[Categories] ADD [Icon] NVARCHAR(50) NULL;
GO
IF COL_LENGTH('fin.Categories', 'SortOrder') IS NULL
    ALTER TABLE [fin].[Categories] ADD [SortOrder] INT NOT NULL CONSTRAINT [DF_Categories_SortOrder] DEFAULT 0;
GO

-- Deployment flags: 1 = Cloud | 2 = OnPremise | 4 = Mobile
IF COL_LENGTH('fin.Listings', 'Deployment') IS NULL
    ALTER TABLE [fin].[Listings] ADD [Deployment] INT NOT NULL CONSTRAINT [DF_Listings_Deployment] DEFAULT 1;
GO

-- CompanySizes flags: 1 = Small (<=50) | 2 = Mid (51-1000) | 4 = Enterprise (>1000)
IF COL_LENGTH('fin.Listings', 'CompanySizes') IS NULL
    ALTER TABLE [fin].[Listings] ADD [CompanySizes] INT NOT NULL CONSTRAINT [DF_Listings_CompanySizes] DEFAULT 7;
GO

IF COL_LENGTH('fin.Listings', 'Languages') IS NULL
    ALTER TABLE [fin].[Listings] ADD [Languages] NVARCHAR(300) NULL;
GO
IF COL_LENGTH('fin.Listings', 'SupportOptions') IS NULL
    ALTER TABLE [fin].[Listings] ADD [SupportOptions] NVARCHAR(300) NULL;
GO
IF COL_LENGTH('fin.Listings', 'IsFeatured') IS NULL
    ALTER TABLE [fin].[Listings] ADD [IsFeatured] BIT NOT NULL CONSTRAINT [DF_Listings_IsFeatured] DEFAULT 0;
GO
IF COL_LENGTH('fin.Listings', 'HeadquartersCountry') IS NULL
    ALTER TABLE [fin].[Listings] ADD [HeadquartersCountry] NVARCHAR(100) NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ListingMedia' AND schema_id = SCHEMA_ID('fin'))
BEGIN
    CREATE TABLE [fin].[ListingMedia]
    (
        [Id]            INT             NOT NULL    IDENTITY(1,1),
        [ListingId]     INT             NOT NULL,
        -- Kind: 1 = Screenshot | 2 = Video
        [Kind]          INT             NOT NULL,
        [Url]           NVARCHAR(500)   NOT NULL,
        [Caption]       NVARCHAR(300)   NULL,
        [SortOrder]     INT             NOT NULL    DEFAULT 0,

        CONSTRAINT [PK_ListingMedia]          PRIMARY KEY CLUSTERED ([Id]),
        CONSTRAINT [FK_ListingMedia_Listings] FOREIGN KEY ([ListingId]) REFERENCES [fin].[Listings] ([Id]) ON DELETE CASCADE
    );

    CREATE NONCLUSTERED INDEX [IX_ListingMedia_ListingId] ON [fin].[ListingMedia] ([ListingId]);

    PRINT 'Created [fin].[ListingMedia]';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ListingFeatures' AND schema_id = SCHEMA_ID('fin'))
BEGIN
    CREATE TABLE [fin].[ListingFeatures]
    (
        [Id]            INT             NOT NULL    IDENTITY(1,1),
        [ListingId]     INT             NOT NULL,
        [GroupName]     NVARCHAR(100)   NOT NULL,
        [Name]          NVARCHAR(200)   NOT NULL,
        [Included]      BIT             NOT NULL    DEFAULT 1,

        CONSTRAINT [PK_ListingFeatures]          PRIMARY KEY CLUSTERED ([Id]),
        CONSTRAINT [FK_ListingFeatures_Listings] FOREIGN KEY ([ListingId]) REFERENCES [fin].[Listings] ([Id]) ON DELETE CASCADE
    );

    CREATE NONCLUSTERED INDEX [IX_ListingFeatures_ListingId] ON [fin].[ListingFeatures] ([ListingId]);

    PRINT 'Created [fin].[ListingFeatures]';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'PricingPlans' AND schema_id = SCHEMA_ID('fin'))
BEGIN
    CREATE TABLE [fin].[PricingPlans]
    (
        [Id]            INT             NOT NULL    IDENTITY(1,1),
        [ListingId]     INT             NOT NULL,
        [Name]          NVARCHAR(100)   NOT NULL,
        [PriceInr]      DECIMAL(18,2)   NULL,
        -- BillingPeriod: 1 = Month | 2 = Year | 3 = One-time
        [BillingPeriod] INT             NOT NULL    DEFAULT 1,
        [PerUser]       BIT             NOT NULL    DEFAULT 0,
        -- Newline-separated highlights
        [Highlights]    NVARCHAR(1000)  NULL,
        [IsPopular]     BIT             NOT NULL    DEFAULT 0,
        [SortOrder]     INT             NOT NULL    DEFAULT 0,

        CONSTRAINT [PK_PricingPlans]          PRIMARY KEY CLUSTERED ([Id]),
        CONSTRAINT [FK_PricingPlans_Listings] FOREIGN KEY ([ListingId]) REFERENCES [fin].[Listings] ([Id]) ON DELETE CASCADE
    );

    CREATE NONCLUSTERED INDEX [IX_PricingPlans_ListingId] ON [fin].[PricingPlans] ([ListingId]);

    PRINT 'Created [fin].[PricingPlans]';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ListingIntegrations' AND schema_id = SCHEMA_ID('fin'))
BEGIN
    CREATE TABLE [fin].[ListingIntegrations]
    (
        [Id]            INT             NOT NULL    IDENTITY(1,1),
        [ListingId]     INT             NOT NULL,
        [Name]          NVARCHAR(150)   NOT NULL,

        CONSTRAINT [PK_ListingIntegrations]          PRIMARY KEY CLUSTERED ([Id]),
        CONSTRAINT [FK_ListingIntegrations_Listings] FOREIGN KEY ([ListingId]) REFERENCES [fin].[Listings] ([Id]) ON DELETE CASCADE
    );

    CREATE NONCLUSTERED INDEX [IX_ListingIntegrations_ListingId] ON [fin].[ListingIntegrations] ([ListingId]);

    PRINT 'Created [fin].[ListingIntegrations]';
END
GO
