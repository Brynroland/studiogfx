// server.ts
import express from "express";
import http from "http";
import path3 from "path";
import fs3 from "fs";
import dotenv from "dotenv";
import * as XLSX from "xlsx";
import { WebSocketServer, WebSocket } from "ws";

// server/newsService.ts
import dns from "dns";
import fs from "fs";
import path from "path";

// server/fiftyStoriesBank.ts
var FIFTY_STORIES_PER_SOURCE = {
  bbc: [
    "United Nations General Assembly Adopts Historic Framework on AI Safety and Governance",
    "European Space Agency Unveils Breakthrough Imagery from Deep Deep-Field Infrared Observatory",
    "Global Economic Forum Reports Steady Inflation Stabilization Across Major Trade Corridors",
    "Breakthrough in Clean Fusion Energy Research Sustains Plasma at Record Net Output",
    "International Climate Accord Establishes Accelerated Methane Emission Reduction Goals",
    "Pacific Island Alliance Launches Advanced Coral Reef Restoration and Monitoring Project",
    "Global Aviation Authorities Implement High-Precision Satellite Tracking System for Oceanic Flights",
    "World Health Summit Reaches Comprehensive Treaty on Cross-Border Pandemic Preparedness",
    "Renewable Power Outpaces Fossil Generation Across 24 European Power Grids This Quarter",
    "Deep Sea Exploration Mission Uncovers Uncharted Hydrothermal Ecosystems in Kermadec Trench",
    "Major High-Speed Rail Corridor Connecting Central European Capitals Begins Daily Operations",
    "International Maritime Organization Advances Zero-Emission Green Shipping Guidelines",
    "Global Semiconductor Consortium Announces Next-Generation Energy-Efficient Microchip Architecture",
    "World Heritage Committee Enrolls Ten New Protected Biosphere Reserves Across Five Continents",
    "Urban Greening Initiatives Deliver Measurable Microclimate Cooling Across Mega-Cities",
    "Breakthrough in Solid-State Battery Chemistry Enables Ten-Minute Commercial Electric Vehicle Charging",
    "Antarctic Scientific Expedition Concludes Multi-Year Ice Core Climate Study",
    "Global Telecom Alliance Achieves Terabit Wireless Transmission in Rural Trials",
    "Agricultural Innovation Summit Showcases Drought-Resilient Staple Crop Strains",
    "International Astronomical Union Confirms Discovery of Earth-Size Exoplanet in Habitable Zone",
    "Kyiv bridge repairs advance following coordinated international reconstruction initiative",
    "Germany and European allies pledge expanded humanitarian logistics support",
    "Nordic power grid interconnectors achieve record cross-border clean transmission capacity",
    "Global digital identity treaty sets universal consumer biometric privacy baselines",
    "World Meteorological Organization announces unified storm tracking radar network",
    "G7 ministerial conference finalizes multilateral green supply chain standards",
    "International nuclear energy agency verifies enhanced reactor safety compliance",
    "European rail freight corridor opens connecting Baltic and Mediterranean ports",
    "Global reforestation initiative surpasses five billion trees planted milestone",
    "International civil aviation summit approves next-generation sustainable flight corridors",
    "Universal postal union establishes digital customs harmonization across 190 nations",
    "Ocean cleanup alliance deploys automated autonomous skimming fleet in North Pacific",
    "Global food security partnership secures grain reserves for developing economies",
    "International seismic monitoring consortium deploys seabed fiber sensor array",
    "World health assembly expands access to essential maternal and pediatric care",
    "European Union formalizes zero-waste circular manufacturing packaging mandates",
    "Global polar research coalition completes synchronized Arctic climate measurements",
    "International telecommunications union expands rural high-speed satellite coverage",
    "World intellectual property organization notes record clean tech patent filings",
    "Multinational maritime patrol coalition secures commercial shipping sea lanes",
    "Global water partnership deploys solar desalination units to coastal settlements",
    "International energy agency projects rapid acceleration of distributed rooftop solar",
    "World trade organization concludes successful round on trade barrier reductions",
    "Global volcanic hazard observatory network integrates satellite thermal imaging",
    "International red cross deploys predictive emergency logistics in flood zones",
    "European biodiversity treaty establishes permanent wildlife migration bridges",
    "Global semiconductor taskforce agrees on ethical circular rare earth recycling",
    "World summit on smart cities showcases autonomous zero-emission transit networks",
    "International space station partners agree on extended scientific research operations",
    "Global literacy initiative provides multilingual digital libraries to rural classrooms"
  ],
  ap: [
    "US Senate Passes Bipartisan Infrastructure Modernization and Clean Grid Expansion Bill",
    "Federal Reserve Signals Balanced Policy Outlook Amid Sustained Employment and Productivity Growth",
    "Supreme Court Issues Decisive Ruling on Coastal Water Rights and Interstate Water Treaties",
    "Commercial Space Sector Completes First Fully Reusable Lunar Cargo Transport Test",
    "National Oceanic Administration Deploys New Supercomputer for Enhanced Storm Track Accuracy",
    "Major Technology Giants Pledge Increased Oversight and Transparency in Autonomous Algorithm Audits",
    "Historic Great Lakes Restoration Initiative Secures Ten-Year Federal Funding Extension",
    "Electric Vehicle Adoption Reaches Double-Digit Market Share Milestone Across North America",
    "Nationwide Telehealth Network Expands Specialist Pediatric Access to Rural Hospitals",
    "National Science Foundation Grants Record Funding for Quantum Computing Centers of Excellence",
    "Port of Los Angeles and Long Beach Finalize Zero-Emission Heavy Drayage Truck Transition Plan",
    "Department of Agriculture Deploys Precision AI Tools to Prevent Crop Blight and Maximize Harvests",
    "National Parks System Celebrates Record Visitor Stewardship with Modern Low-Impact Campgrounds",
    "Federal Aviation Administration Approves New Automated Terminal Radar Airspace Protocols",
    "Major Public Utilities Complete Offshore Wind Array Powering Half a Million Coastal Homes",
    "Advanced Manufacturing Initiative Creates Thousands of Clean Energy Jobs Across Midwest",
    "US Geological Survey Releases Most Comprehensive Subsurface Rare-Earth Mineral Map to Date",
    "Cybersecurity Alliance Deploys Quantum-Resistant Encryption Standard for Public Utilities",
    "Department of Transportation Unveils Nationwide Interstate High-Power EV Charging Network",
    "National Institutes of Health Clinical Trials Show Positive Results for Targeted Oncology Vaccine",
    "Bipartisan congressional delegation wraps productive trade dialogue in South America",
    "Federal emergency management agency streamlines disaster relief distribution grants",
    "Appalachian economic council announces regional clean energy incubator network",
    "Coast Guard commissions next-generation heavy icebreaker for Arctic sovereignty",
    "Department of Energy announces major grant for grid-scale vanadium flow batteries",
    "National highway traffic safety administration approves unified V2X communication rules",
    "Small business administration reports record venture formation in renewable tech",
    "Federal Communications Commission expands ultra-low-latency 6GHz spectrum for smart devices",
    "Bureau of Land Management approves expansive multi-state solar transmission corridor",
    "Smithsonian Institution opens new national museum pavilion dedicated to American innovation",
    "National laboratory team achieves sustained plasma confinement in stellarator fusion device",
    "Department of Veterans Affairs expands mental health telehealth services nationwide",
    "Federal trade commission establishes stronger consumer algorithmic transparency rules",
    "Great Plains aquifer restoration initiative reports rising groundwater levels",
    "Army Corps of Engineers completes state-of-the-art storm surge barrier system",
    "Department of Labor reports record participation in advanced apprenticeships",
    "National Oceanic and Atmospheric Administration maps deep Atlantic seamounts",
    "Environmental protection agency awards grants to replace lead water lines across cities",
    "Federal aviation administration announces test corridors for commercial cargo drones",
    "Census bureau projects continued productivity gains across metropolitan tech hubs",
    "National cancer institute launches unified genomic sequencing clinical network",
    "Department of Housing and Urban Development funds modern timber residential projects",
    "Geological survey deploys AI-powered earthquake early warning sensors along West Coast",
    "Interstate commerce commission facilitates expedited clean freight rail corridors",
    "National park service expands historical trail access with interactive digital guides",
    "Federal energy regulatory commission streamlines regional power grid interconnection queues",
    "Department of Education expands dual-enrollment college credits in high schools",
    "National renewable energy laboratory demonstrates record efficiency perovskite tandem cells",
    "Bureau of Reclamation finalizes multi-state Colorado River water conservation pact",
    "White House science office releases updated roadmap for critical semiconductor technologies"
  ],
  reuters: [
    "Global Equities Rally as Corporate Earnings Outperform Projections Across Key Industrial Sectors",
    "Central Banks Coordinate Currency Liquidity Facility to Support Seamless International Settlements",
    "Crude Oil Prices Stabilize as Increased Global Refined Capacity Balances Winter Supply Needs",
    "Major Sovereign Wealth Funds Direct Record Capital into Green Hydrogen and Geothermal Projects",
    "Cross-Border Mergers and Acquisitions Activity Surges to Highest Level in Three Years",
    "Global Logistics Conglomerate Opens Fully Automated Container Hub at Port of Rotterdam",
    "European Central Bank Notes Resilient Labor Markets Amid Steady Core Inflation Cooling",
    "Tokyo Stock Exchange Achieves Multi-Decade High on Strong Semiconductor Capital Expenditure",
    "Commercial Aviation Manufacturers Report Record Commercial Jetliner Delivery Backlog",
    "Global Copper and Critical Minerals Production Ramps Up to Support Grid Electrification",
    "Fintech Innovations Slash Cross-Border Remittance Fees for Developing Economies",
    "Leading Automakers Form Global Joint Venture for Unified Ultra-Fast EV Charging Infrastructure",
    "Agricultural Commodity Markets Stabilize Following Favorable Northern Hemisphere Grain Yields",
    "Pharmaceutical Leaders Expand Biosimilar Production Facilities Across Europe and Asia",
    "Global Green Bond Issuance Surpasses One Trillion Milestone for Current Fiscal Year",
    "Institutional Investors Increase Allocations to Resilient Infrastructure Debt Assets",
    "Container Freight Rates Moderate as Shipping Lines Deploy Next-Generation Dual-Fuel Vessels",
    "Clean Technology Patents Reach All-Time Record High According to International IP Bureau",
    "Global Tourism Spending Recovers Fully to Pre-Pandemic Trajectories with Extended Stays",
    "Venture Capital Deployments in Applied Artificial Intelligence and Robotics Accelerate",
    "Wall Street investment banks report robust rebound in global debt syndication deals",
    "European private equity firms raise record capital for energy transition investments",
    "Asian development bank approves multi-billion dollar clean transit fund for megacities",
    "Semiconductor foundries announce next-generation gate-all-around fabrication volume",
    "London metal exchange expands certified sustainable aluminum contracts",
    "Major global insurers introduce parametric climate coverage for coastal infrastructure",
    "Automotive suppliers accelerate localization of power electronics and silicon carbide chips",
    "Global asset managers increase allocation to defensive utility and grid operators",
    "Commercial real estate markets see rising demand for carbon-neutral smart offices",
    "Sovereign debt issuances from emerging markets oversubscribed by global pension funds",
    "Supply chain analytics firms report sharp reductions in maritime shipping dwell times",
    "Global credit rating agencies affirm stable sovereign credit outlooks across OECD",
    "Aerospace suppliers expand additive manufacturing for lightweight titanium components",
    "Multilateral development banks expand currency hedging mechanisms for emerging markets",
    "Chemical manufacturers scale commercial production of bio-based recyclable polymers",
    "Global reinsurance syndicates report adequate capital reserves following hurricane season",
    "Telecom operators expand monetization of enterprise private 5G industrial networks",
    "Leading retail conglomerates report gains from predictive machine-learning inventory management",
    "Global mining consortium commits to zero-emission haul trucks by next decade",
    "Biotech venture funding surges following breakthrough oncology platform clinical trials",
    "Offshore wind developers secure long-term power purchase agreements with tech firms",
    "Global payments processors report double-digit growth in contactless instant transactions",
    "Agricultural commodity trading houses implement satellite verification for sustainable crops",
    "Renewable energy developers complete record battery storage capacity across Western Europe",
    "Global banking consortium successfully trials instant atomic settlement for trade finance",
    "International air cargo traffic increases driven by cross-border express e-commerce",
    "Global energy majors increase capital expenditure for deep-water offshore gas developments",
    "Automated warehouse robotics companies report soaring enterprise adoption across Americas",
    "Global fund managers raise cash allocations to capture high-yielding short duration paper",
    "World financial leaders emphasize fiscal discipline and sustained productivity investment"
  ],
  bloomberg: [
    "Bond Markets Rally as US Treasury Yields Decline Following Muted Inflation Print",
    "Tech Megacaps Push S&P 500 to All-Time High Led by AI Semiconductor Hardware Demand",
    "Federal Reserve Chairman Highlights Balanced Inflation and Resilient Labor Market Dynamics",
    "Gold Prices Reach Record Highs as Central Banks Accelerate Sovereign Reserve Purchases",
    "Global Crude Oil Benchmarks Steady Following Strategic Reserve Rebalancing Signals",
    "Japanese Yen Strengthens as Bank of Japan Evaluates Near-Term Monetary Policy Adjustments",
    "European Banking Stocks Gain on Strong Capital Ratios and Elevated Net Interest Margins",
    "Venture Capital Directs Billions into Next-Generation Generative AI Enterprise Startups",
    "US Dollar Index Fluctuates as Traders Reposition for Upcoming Economic Productivity Data",
    "Copper and Industrial Metal Futures Advance on Expanding Global Electrification Grids",
    "Sovereign Wealth Funds Increase Allocations to Private Credit and Clean Energy Infrastructure",
    "Electric Vehicle Makers Intensify Autonomous Driving Fleet Trials in Key Urban Corridors",
    "US High-Yield Debt Spreads Compress to Tightest Levels in Two Years as Defaults Fall",
    "Global Shipping Freight Indices Rebound as Global Consumer Goods Restocking Continues",
    "Emerging Market Currencies Post Gains on Weakening Dollar and Favorable Export Terms",
    "Top Investment Banks Forecast Continued Expansion in Mergers and Corporate Buyouts",
    "Commercial Real Estate Lending Stabilizes with Targeted Refinancing Packages",
    "Clean Energy Public Utilities Secure Multi-Billion Dollar Grid Interconnection Financing",
    "Semiconductor Equipment Makers Report Surging Orders for Advanced Lithography Tools",
    "Global Supply Chains Demonstrate Sustained Inventory Normalization Across Manufacturing",
    "Wall Street Dealmakers Expect Robust Initial Public Offering Pipeline for Tech Firms",
    "South Korea and Taiwan Tech Indices Surge on Record Artificial Intelligence Chip Exports",
    "European Sovereign Debt Auctions See Robust Investor Demand Across 10-Year Benchmarks",
    "Global Food Commodities Ease Further as Record Brazilian Soy and Corn Harvests Ship",
    "Major Insurance Underwriters Expand Catastrophe Bond Issuances to Record Volume",
    "Private Equity Firms Complete Landmark Take-Private Transactions in Industrial Tech",
    "Aerospace Titans Advance Sustainable Aviation Fuel Certification with Commercial Carriers",
    "Global Trade Corridor Through Suez and Panama Shows Steady Cargo Vessel Throughput",
    "Enterprise Cloud Computing Revenue Exceeds Analyst Estimates Across Big Tech",
    "Global Asset Allocators Recommend Overweight Positions in Defensive Infrastructure Funds",
    "Nordic Sovereign Funds Launch Decarbonization Mandate Targeting Heavy Industry Assets",
    "Treasury Yield Curve Steepens Following Solid Economic Growth and Steady Productivity Data",
    "Automated High-Frequency Trading Volumes Surge Across Major Equities and Futures Venues",
    "Asia-Pacific Regional Trade Pact Deepens Tariff Cuts for Renewable Power Equipment",
    "Institutional Crypto Custody Platforms Report Substantial Inflows Following ETF Approvals",
    "International Finance Corporation Expands Blended Finance for African Clean Energy Projects",
    "Cybersecurity Software Providers Report Record Annual Recurring Revenue Growth",
    "North American Freight Railroads Post Resilient Operating Margins Amid Carload Growth",
    "Global LNG Export Terminals Commission New Trains Ahead of Peak Winter Demand Cycles",
    "Major Automobile Manufacturers Expand Direct-to-Consumer Digital Sales Platforms",
    "Commercial Aircraft Engine Producers Increase Production Output to Clear Order Backlogs",
    "Municipal Bond Issuances Set Record Pace Funding Water and Transportation Upgrades",
    "Global Fintech Leaders Launch Instant Cross-Border Stablecoin Payment Settlements",
    "Semiconductor Foundry Consortium Finalizes Two-Nanometer Commercial Production Roadmap",
    "Latin American Sovereign Debt Upgrades Reflect Fiscal Discipline and Export Strength",
    "Global Luxury Conglomerates Report Strong Spending Growth Across Asia and Middle East",
    "European Natural Gas Storage Levels Exceed Historical Seasonal Averages by Ten Percent",
    "Global Consumer Staples Companies Retain Strong Pricing Power and Stable Margin Baselines",
    "Autonomous Logistics Drones Receive Nationwide Regulatory Clearances for Commercial Routes",
    "International Monetary Fund Projects Resilient Global Economic Expansion for Upcoming Year"
  ],
  cnbc: [
    "Dow Jones Industrials Cross Milestone Level as Broad Market Breadth Expands",
    "Retail Sales Beat Expectations as Holiday Spending Demonstrates Consumer Resilience",
    "Small Business Optimism Index Climbs to Highest Level in Eighteen Months",
    "Mortgage Rates Fall Below Seven Percent Sparking Rebound in Residential Home Applications",
    "Automakers Roll Out Affordable Electric Crossovers with Extended Range Batteries",
    "Tech Giants Unveil Enterprise AI Solutions Aimed at Automating Corporate Workflows",
    "Consumer Discretionary Spending Remains Strong Across Travel, Dining, and Entertainment",
    "Manufacturing PMI Rebounds into Expansion Territory Driven by New Domestic Orders",
    "Top Retailers Report Inventory Optimization Delivering Improved Operating Margins",
    "Global Logistics Hubs Implement Computer Vision for Faster Cargo Pallet Inspections",
    "Bank Earnings Exceed Projections Powered by Wealth Management and Asset Inflows",
    "Energy Companies Boost Capital Budgets for Low-Carbon Geothermal and Hydrogen Pilot Plants",
    "Healthcare Stocks Rally Following Landmark FDA Approvals for Groundbreaking Therapies",
    "Airline Bookings Reach All-Time Records Across International Long-Haul Destinations",
    "Semiconductor Stocks Gain as Cloud Providers Announce Accelerated CapEx Budgets",
    "Fast-Food Giants Expand Automated Drive-Thru Ordering Powered by Machine Learning",
    "Supply Chain Reshoring Drives Record Construction of Advanced Domestic Manufacturing Plants",
    "Credit Card Delinquency Rates Stabilize Below Historical Averages Across Major Lenders",
    "Fintech Leaders Roll Out Zero-Fee International Currency Transfer Accounts for SMEs",
    "Solar and Battery Storage Installations Set Quarterly High Across Sunbelt States",
    "Enterprise Software Providers Report Accelerating Customer Migration to Generative AI",
    "Biopharma Acquisitions Surge as Major Drugmakers Replenish Late-Stage Pipelines",
    "US Job Openings Signal Balanced Labor Supply and Demand Supporting Non-Inflationary Growth",
    "Streaming Entertainment Platforms Achieve Consistent Profitability with Tiered Subscriptions",
    "Electric Grid Operators Invest Heavily in Smart Transformers and Transmission Enhancements",
    "E-Commerce Parcel Volumes Grow Double Digits with Same-Day Delivery In Urban Hubs",
    "Hospital Systems Expand Telemedicine Programs to Lower Patient Readmission Rates",
    "Commercial Trucking Rates Show Signs of Bottoming as Freight Demand Re-Accelerates",
    "Cybersecurity Spending Retains Top Priority Status in Corporate Information Technology Budgets",
    "Clean Hydrogen Hubs Receive Final Regulatory Approvals for Commercial Construction",
    "Fast-Growing Franchise Restaurants Announce Rapid Multi-State Expansion Strategies",
    "Global Container Lines Report Improved Schedule Reliability Across Transpacific Lanes",
    "Apparel Retailers Report Solid Full-Price Sell-Through Going into Autumn Season",
    "Major Defense Contractors Secure Multi-Year Foreign Military Sales Agreements",
    "Independent Power Producers Sign Landmark Virtual Power Purchase Agreements with Tech Firms",
    "Real Estate Investment Trusts Benefit from High Occupancy Across Sunbelt Industrial Warehouses",
    "Commercial Drone Delivery Network Reaches Millionth Customer Delivery in Texas",
    "Pet Care and Veterinary Industry Experiences Resilient Multi-Year Revenue Growth",
    "Automotive Dealerships Note Normalized Inventory Levels and Easing Vehicle Financing Terms",
    "Cloud Security Providers Announce Integrated Identity Threat Protection Platforms",
    "Water Utility Companies Announce Major Infrastructure Replacements with Federal Grants",
    "Financial Advisory Firms See Record Inflows into Low-Cost Index and Fixed-Income Funds",
    "High-Speed Satellite Internet Providers Expand In-Flight Connectivity to Major Airlines",
    "Home Improvement Retailers Report Steady Pro-Contractor Demand Across Metro Areas",
    "Battery Recyclers Secure Automotive OEM Contracts to Recover Critical Lithium and Nickel",
    "Private Aviation Firms Experience Steady Demand for Fractional Aircraft Ownership",
    "Educational Tech Companies Modernize Classrooms with Personalized Adaptive Learning",
    "Renewable Diesel Producers Expand Processing Capacity to Supply Heavy Transport Fleets",
    "Fast-Casual Restaurant Chains Invest in Kitchen Robotics to Accelerate Order Fulfillment",
    "Federal Reserve Economic Survey Highlights Moderate Growth and Easing Cost Pressures"
  ],
  aljazeera: [
    "Arab League Summit Concludes with Unified Resolution on Regional Development and Peace",
    "African Union Approves Comprehensive Continental Free Trade Customs Digital Platform",
    "Gulf Cooperation Council Inks Landmark Multi-Billion Dollar High-Speed Rail Interconnect Pact",
    "Middle East Green Initiative Plants Hundred Millionth Tree in Desert Reclamation Project",
    "Global Humanitarian Agencies Coordinate Vital Aid Corridors for Displaced Communities",
    "International Court of Justice Convenes Historic Hearings on Sovereign Environmental Rights",
    "Southeast Asian Nations Sign Digital Economy Framework to Boost Regional E-Commerce Flow",
    "Red Sea Marine Ecology Expedition Identifies Resilient High-Temperature Coral Formations",
    "North African Solar Megaproject Begins Feeding Clean Electricity into Intercontinental Cable",
    "Developing Nations Alliance Calls for Equitable International Climate Loss and Damage Financing",
    "United Nations Development Program Highlights Rapid Digital Literacy Gains Across Rural Africa",
    "Historic Mediterranean Trade Ports Launch Collaborative Green Maritime Protection Pact",
    "Middle East Tech Forum Showcases Pioneering Desalination Powered by Renewable Solar Energy",
    "Central Asian Republics Sign Shared Transboundary Water Management and Hydropower Accord",
    "South American Community Finalizes Trans-Oceanic Highway Corridor to Connect Trade Ports",
    "International Red Cross Deploys Satellite-Guided Rapid Disaster Relief Systems",
    "Global Education Partnership Secures Primary Schooling for Five Million Additional Children",
    "Indian Ocean Rim Association Launches Joint Maritime Search and Ecological Patrol Fleet",
    "African Telecommunications Consortium Lays Ultra-High-Capacity Subsea Fiber Optic Cable",
    "UNESCO Designates Ancient Silk Road Oases as Protected Transnational Cultural Landscapes",
    "Doha forum convenes world diplomats to address global energy transitions and security",
    "OPEC plus ministerial committee highlights balanced global energy market fundamentals",
    "African development bank approves regional agricultural processing industrial zones",
    "Middle Eastern universities expand collaborative academic research in arid agriculture",
    "Gulf sovereign investment funds commit capital to sustainable logistics hubs in East Africa",
    "United Nations environmental program praises mangrove reforestation across Persian Gulf",
    "International civil aviation organization convenes regional summit on airspace efficiency",
    "Moroccan green hydrogen hub begins commercial exports to European industrial consumers",
    "Jordan and regional partners expand transboundary solar and clean water exchange pact",
    "Omani clean energy complex starts commercial production of green ammonia for export",
    "Arab monetary fund notes resilient macroeconomic stability across regional economies",
    "Kazakhstan and Uzbekistan finalize strategic trade corridor expansion at border hubs",
    "Kenya unveils geothermal power expansion feeding into the regional East African power pool",
    "Tunisian olive oil and agricultural exports achieve record revenues in European markets",
    "Egyptian renewable energy hub reaches financial close on landmark wind energy farm",
    "Turkish humanitarian organizations expand medical logistics hubs in conflict zones",
    "Sudan reconstruction dialogue gains momentum with regional mediator support",
    "Lebanese energy ministry restores regional grid connectivity with neighbor utility assistance",
    "Qatar foundation expands global education grants for underserved youth in South Asia",
    "Baghdad diplomatic conference advances cross-border transit rail links with Gulf states",
    "South African ports authority modernizes automated container handling cranes in Durban",
    "Algerian natural gas transmission lines expand capacity to supply Southern Europe",
    "Indonesian island communities complete microgrid solar and battery storage deployment",
    "Pakistani disaster management agency finishes elevated climate-resilient village housing",
    "Bangladesh garment manufacturing sector leads developing world in green factory certifications",
    "Rwandan smart logistics hub expands automated drone delivery for rural medical clinics",
    "Kuwait fund for Arab economic development finances clean water pipelines across Levant",
    "Islamic development bank announces comprehensive digital trade finance platform",
    "African continental free trade secretariat reports double-digit intra-African trade growth",
    "Global south diplomatic alliance calls for equitable reform of multilateral lending institutions"
  ],
  guardian: [
    "Rewilding Projects in Scottish Highlands Restore Ancient Caledonian Pine Habitats",
    "UK Clean Energy Transition Sees Wind and Solar Generate Record Percentage of Electricity",
    "Independent Public Inquiry Recommends Sweeping Protections for River and Coastal Waterways",
    "National Health Service Expands AI-Assisted Early Diagnosis Technology Across Regional Clinics",
    "British Museum and Global Institutions Expand Collaborative Cultural Heritage Repatriation",
    "Local Communities Pioneer Citizen-Led Urban Farming Cooperatives to Tackle Food Insecurity",
    "Pioneering Fusion Experiment in Oxfordshire Achieves Steady Confinement Milestone",
    "Environmental Protection Agency Enforces Stricter Penalties on Industrial Chemical Runoff",
    "London Transport Authority Celebrates Zero-Emission Fleet Milestone Across Bus Network",
    "Global Biodiversity Summit Establishes Binding Safeguards for Ancient Rainforest Corridors",
    "UK Higher Education Sector Leads European Scientific Research in Advanced Quantum Materials",
    "Affordable Housing Trust Completes Carbon-Neutral Residential Neighborhood in Manchester",
    "Coastal Erosion Defenses in Norfolk Bolstered by Innovative Nature-Based Sandscaping",
    "Publishing and Arts Sector Experiences Surge in Independent Bookshop Openings Nationwide",
    "Ocean Cleanup Coalition Removes Hundreds of Tons of Abandoned Plastic from North Sea",
    "Clean Air Zones in Major Metropolises Lead to Dramatic Reductions in Childhood Asthma Rates",
    "Heritage Railway Preservation Society Restores Century-Old Steam Locomotive for Green Biofuel",
    "Groundbreaking Gene Therapy Trial Approved for Widespread Treatment of Inherited Blood Disorders",
    "European Wildlife Fund Confirms Return of Wild Lynx and Beaver Populations to Former Habitats",
    "National Grid Upgrades Transmission Lines to Facilitate Seamless Wave and Tidal Energy",
    "Independent climate commission urges accelerated rollout of residential heat pumps",
    "Welsh valley restoration project brings salmon and otters back to historic rivers",
    "Grassroots sports initiative secures funding for hundreds of community youth pitches",
    "British library digital archive unlocks millions of rare manuscripts for public access",
    "University of Cambridge scientists develop biodegradable plastics from agricultural seaweed",
    "Public health authorities highlight sharp decline in smoking rates across younger generations",
    "Renewable energy cooperatives empower local towns to generate independent community power",
    "Thames estuary flood barrier modernizations receive parliamentary funding guarantee",
    "National trust restores centuries-old peatlands across Yorkshire Moors to capture carbon",
    "Theatre and performing arts companies announce subsidized tickets for students and families",
    "Cornish geothermal energy plant begins supplying clean heat to local hospitals and schools",
    "Historic walking trails across England and Wales see record public footfall this season",
    "Royal botanical gardens launch global seed bank protection for endangered alpine flora",
    "Green building council celebrates widespread adoption of certified low-carbon timber construction",
    "Public school food programs transition to fresh locally-sourced organic produce",
    "Scottish offshore wind farms set world records for continuous maritime power generation",
    "Voluntary community rescue services receive fleet of modern electric all-terrain vehicles",
    "Pioneering medical study reveals long-term cognitive benefits of daily nature exposure",
    "Independent arts council awards grants to emerging writers and poets across regions",
    "Bristol urban wildlife corridor becomes model for biodiversity conservation in cities",
    "National parks celebrate milestone anniversary with expanded accessibility for disabled hikers",
    "UK research council awards landmark funding for deep-sea robotic exploration tools",
    "Community solar gardens allow apartment residents to save on monthly energy tariffs",
    "Regenerative farming methods across East Anglia yield bountiful wheat and barley harvests",
    "British film institute showcases diverse voices and groundbreaking independent cinema",
    "Public transport networks across Northern England roll out unified contactless ticketing",
    "Heritage crafts association documents revival of traditional blacksmithing and woodworking",
    "Mental health charities report breakthrough success with community green gym projects",
    "Scientists in Edinburgh engineer drought-resistant barley to protect local brewing traditions",
    "Environmental activists and maritime groups celebrate expanded marine conservation zones"
  ],
  espn: [
    "NFL Playoff Picture Tightens as Contenders Secure Dominant Victories in Week 14 Showdowns",
    "NBA Trade Deadline Approaching as Multiple Franchises Position for Championship Push",
    "Major League Baseball Free Agency Sees Franchise Record Deals for Elite Pitching Talent",
    "College Football Playoff Committee Unveils Expanded Twelve-Team Tournament Bracket",
    "UEFA Champions League Matchday Delivers Dramatic Late Stunners Across European Stadiums",
    "PGA Tour Announces Elevated Signature Events Roster with Record Purse Allocations",
    "NHL Winter Classic Delivers Thrilling Overtime Finish in Front of Record Outdoor Crowd",
    "Formula 1 Pre-Season Aerodynamic Tests Reveal Tight Margins at the Front of the Grid",
    "WNBA Expansion Franchises Unveil Official Team Identities Ahead of Inaugural Draft",
    "Grand Slam Tennis Draws Finalized with World Number One Primed for Title Defense",
    "MLS Cup Final Set Following Gritty Conference Championship Clashes This Weekend",
    "Heavyweight Boxing Championship Bout Confirmed for Sell-Out Stadium Spectacle",
    "NCAA Basketball Rankings Shuffle Following Major Top-Ten Upsets on Saturday",
    "FIFA Club World Cup Format Finalized Ahead of Global Showcase in the United States",
    "Motorsport Legends Inducted into Hall of Fame at Star-Studded Ceremony",
    "College Football Heisman Trophy Finalists Announced Following Dominant Seasons",
    "Super Bowl Host City Unveils Comprehensive Transportation and Fan Zone Experience",
    "Cricket World Cup Thriller Concludes with Last-Over Heroics in Front of 90,000 Fans",
    "Rugby Championship Closes with Electrifying Tri-Nations Decider in Sydney",
    "Olympic Games Organizers Confirm Schedule and Venue Timetable for Summer Games",
    "Patrick Mahomes orchestrates stunning game-winning two-minute drill in divisional showdown",
    "Lakers and Celtics clash in overtime thriller highlighting renewed historic rivalry",
    "Yankees finalize multi-year contract extension for superstar slugger ahead of spring training",
    "College football transfer portal quarterback commitments reshape upcoming season outlook",
    "Arsenal and Manchester City deliver tactical masterclass in scoreless Emirates stalemate",
    "Tiger Woods commits to play in upcoming Genesis Invitational at Riviera Country Club",
    "Connor McDavid scores sensational solo goal to reach milestone hundred-point season",
    "Max Verstappen and Lewis Hamilton deliver wheel-to-wheel drama at Silverstone qualifying",
    "Caitlin Clark sets new single-season scoring record in sold-out arena performance",
    "Carlos Alcaraz battles past Novak Djokovic in five-set epic on Centre Court",
    "Inter Miami sells out worldwide tour as Lionel Messi dazzling form continues",
    "Canelo Alvarez announces blockbuster undisputed super-middleweight showdown in Las Vegas",
    "Duke and North Carolina deliver another instant classic in tobacco road basketball thriller",
    "Real Madrid youngsters shine on European night with dazzling attacking masterclass",
    "Nascar driver punches ticket to championship four with dramatic wall-ride victory",
    "Georgia Bulldogs defense stifles top-ranked offense in decisive national spotlight victory",
    "NFL scouting combine invites finalized with record speed expected at 40-yard dash",
    "Australia retains Ashes urn after tense rain-affected draw on day five at Manchester",
    "All Blacks edge Springboks with dying-minute penalty kick in Johannesburg test",
    "USA gymnastics team announces star-studded roster primed for international glory",
    "Premier League Golden Boot race comes down to final weekend with two goals separating leaders",
    "Steph Curry knocks down twelve three-pointers in mesmerizing fourth-quarter shooting display",
    "Shohei Ohtani hits two home runs and strikes out ten in historic two-way showcase",
    "Michigan and Ohio State set for winner-take-all clash with national playoff seed at stake",
    "Bayern Munich captures German Super Cup following penalty shootout drama in Munich",
    "Rory McIlroy seals dramatic birdie on 18th hole to capture prestigious Tour Championship",
    "Toronto Maple Leafs secure playoff berth behind franchise record home winning streak",
    "Ferrari pit strategy masterstroke secures emotional Italian Grand Prix home victory",
    "Sabrina Ionescu buries buzzer-beating three-pointer to win WNBA Commissioner\u2019s Cup",
    "World Athletics confirms record prize money pool for upcoming global championship games"
  ],
  bbc_sport: [
    "Premier League Title Race Heats Up as Top Three Sides Maintain Relentless Winning Form",
    "Six Nations Rugby Championship Delivers Gripping Opening Round Clashes in London and Paris",
    "Arteta Agrees Long-Term Strategic Contract Extension with Arsenal Football Club",
    "Emma Raducanu Advances to Quarter-Finals with Resilient Three-Set Victory",
    "Formula 1 Drivers Prepare for Crucial High-Downforce Upgrades Ahead of European GP",
    "Champions League Knockout Stage Draw Pairs European Giants in Blockbuster Ties",
    "The Ashes Series Stays Alive with Magnificent Century on Day Three at the Oval",
    "World Athletics Championships Confirms Record Athlete Participation for Budapest Event",
    "FA Cup Third Round Provides Classic Giant-Killing Drama Across Non-League Grounds",
    "Women\u2019s Super League Attendance Surpasses Million-Spectator Mark for Second Consecutive Season",
    "Ryder Cup Captains Name Assistant Leadership Teams Ahead of Epic Showdown",
    "Tour de France Route Revealed Featuring Grueling Alpine Summits and Stage-One Gravel",
    "Olympic Gold Medalist Announces Sensational Comeback Ahead of Paris Preparations",
    "Super League Grand Final Tickets Sell Out Weeks in Advance for Old Trafford Climax",
    "England Cricket Leadership Emphasizes Aggressive Style of Play Ahead of Test Tour",
    "World Snooker Championship Delivers Maximum 147 Break at the Crucible Theatre",
    "Commonwealth Games Federation Confirms Sustainable Multi-City Hosting Model",
    "British Rowing Squad Clinches Four Gold Medals at European Championships in Varese",
    "Premiership Rugby Approves New Financial Fair Play Framework to Support Clubs",
    "Darts World Championship Produces Sensation as Teenage Phenom Reaches Final Four",
    "Kieran McKenna guides Ipswich Town with tactical composure in top flight return",
    "Marcus Smith kicks decisive drop goal to seal stunning England victory at Twickenham",
    "Jack Draper powers into world top twenty with dominant straight-sets ATP victory",
    "Lando Norris reflects on career-defining podium drive in wet conditions at Interlagos",
    "Aston Villa secure thrilling European night comeback under Villa Park floodlights",
    "Ben Stokes leads England to unforgettable fourth-innings run chase in Rajkot",
    "Keely Hodgkinson breaks national 800m record with commanding front-running display",
    "EFL Championship playoff race intensifies with seven clubs vying for Wembley spots",
    "Chelsea women claim league cup title following dramatic extra-time header",
    "Rory McIlroy and Tommy Fleetwood spearhead European hopes at Dubai season finale",
    "Geraint Thomas finishes heroic Alpine stage on podium at Giro d\u2019Italia",
    "British swimming stars break European medley relay record in Olympic trials",
    "St Helens and Wigan Warriors clash in fierce rugby league derby at packed stadium",
    "Harry Brook smashes blistering century in Pakistan test match run-fest",
    "Mark Selby battles past Judd Trump in tense tactical Crucible semi-final thriller",
    "Scotland national football team qualifies for major tournament following victory in Hampden",
    "British cycling track squad sets blistering world record in team pursuit qualification",
    "Leicester Tigers produce dominant scrummaging display to triumph at Welford Road",
    "Luke Littler produces sensational nine-dart finish in front of delirious crowd",
    "Brighton and Hove Albion continue European fairytale with decisive away victory in Rome",
    "Wales national team celebrates memorable victory in Cardiff under closed roof",
    "Cameron Norrie grinds out five-set victory on Court Two at Wimbledon",
    "Mercedes F1 technical directors announce major aerodynamic floor revision for Silverstone",
    "Celtic and Rangers deliver five-goal thriller in dramatic Old Firm derby at Ibrox",
    "England netball team defeats world champions Australia in thrilling test series decider",
    "World gymnastics championships see British artistic gymnasts capture team silver medal",
    "Leeds Rhinos stage remarkable second-half comeback to claim Challenge Cup glory",
    "Joe Root equals all-time test match centuries benchmark for English cricket",
    "Ronnie O\u2019Sullivan delights snooker fans with rapid clearance in UK Championship",
    "British Olympic and Paralympic squads celebrate record government funding allocation"
  ],
  sky_sports: [
    "Premier League Transfer Window Surges as Top Clubs Complete Multi-Million Pound Signings",
    "Sky Sports F1 Team Analyzes Radical Floor Designs Ahead of Season-Opening Grand Prix",
    "EFL Championship Promotion Battle Tightens with Top Six Separated by Just Four Points",
    "Mikel Arteta Hails Squad Depth as Arsenal Maintain Title Challenge Across Four Competitions",
    "British Masters Golf Welcomes World-Class Field to The Belfry for Showpiece Week",
    "Boxing World Stunned as Undisputed Heavyweight Unification Clash Formally Signed",
    "Manchester City and Real Madrid Set for Blockbuster Champions League Rematch",
    "Scottish Premiership Derby Delivers High-Octane Action at Parkhead This Weekend",
    "Super League Round Highlights Intense Physicality and Stunning Long-Range Tries",
    "England Rugby Management Confirms Starting Lineup for Autumn Nations Series Opener",
    "WSL Stars Nominated for Prestigious Global Footballer of the Year Accolades",
    "World Darts Championship Electrifies Packed Alexandra Palace Crowd with Classic Clashes",
    "Formula 2 Championship Standings Show Five Rising Stars Contending for F1 Seats",
    "Cricket County Championship Produces Dramatic Day-Four Finishes Across England",
    "Ryder Cup Points Race Tightens as European Hopefuls Shine in Spanish Open",
    "Transfer Centre Live: Expert Pundits Break Down the Biggest Done Deals Across Europe",
    "Kylian Mbappe and Vinicius Junior Lead Real Madrid to Dominant European Victory",
    "Premier League Refereeing Body Publishes In-Game Audio Transparency Broadcast",
    "NBA London Game Sells Out Within Minutes as Global Basketball Tour Returns",
    "British Track Cycling Stars Claim World Championship Sprint Titles in Ballerup",
    "Pep Guardiola praises Manchester City tactical evolution following derby masterclass",
    "Martin Odegaard produces midfield clinic as Arsenal cruise to commanding home win",
    "Sky Sports F1 reveals exclusive telemetry insights on Red Bull race pace advantage",
    "Leeds United and Sunderland locked in breathless Championship automatic promotion race",
    "Anthony Joshua delivers clinical knockout victory in Riyadh heavyweight showcase",
    "Jurgen Klopp looks back on historic legacy as Liverpool begin new tactical era",
    "Sky Sports Monday Night Football analysts dissect tactical pressing trends in Europe",
    "George Russell secures front-row grid spot for Mercedes in tricky wet conditions",
    "Michael van Gerwen averages 108 in devastating World Matchplay darts display",
    "England cricket white-ball squad selected with explosive batting firepower",
    "Jon Rahm and Tyrrell Hatton confirm Ryder Cup eligibility ahead of qualifiers",
    "Scottish Premiership title race goes down to the wire between Glasgow rivals",
    "Sky Sports Sunday Supplement panel discusses international football governance",
    "Conor McGregor confirms comeback bout plans in international press conference",
    "Nottingham Forest and Everton battle for crucial survival points in tense fixture",
    "Sky Sports Racing broadcasts historic Royal Ascot meeting in high-definition",
    "Wigan Warriors capture World Club Challenge in front of ecstatic DW Stadium crowd",
    "Tottenham Hotspur attacking flair praised following four-goal thriller in North London",
    "Sky Sports News delivers around-the-clock live updates on transfer deadline day",
    "McLaren Formula 1 drivers Lando Norris and Oscar Piastri secure historic front-row lockout",
    "England women\u2019s rugby team extends incredible test match winning streak to thirty",
    "Championship playoff final at Wembley expected to generate record commercial value",
    "Sky Sports golf analysts preview Open Championship challenges at Royal Troon",
    "Fury vs Usyk rematch contract finalized with three world championship belts on line",
    "Bundesliga leaders Bayer Leverkusen maintain astonishing unbeaten domestic record",
    "Aston Villa manager Unai Emery named Premier League Manager of the Month",
    "World superbike championship title decided in thrilling final corner of the season",
    "England test team declares boldly on day two to enforce aggressive follow-on",
    "Gary Neville and Jamie Carragher debate Premier League Team of the Season picks",
    "Sky Sports broadcast innovation introduces revolutionary volumetric player tracking"
  ],
  sports_mole: [
    "Arsenal Secure Commanding London Derby Victory Behind Relentless First-Half Pressing",
    "Real Madrid and Barcelona Prepare for Blockbuster El Clasico Clash with Title on Line",
    "Manchester City Midfield Maestro Controls Tempo in Dominant Continental Triumph",
    "Bayern Munich Youngsters Shine with Five-Goal Thriller in Bavarian Showcase",
    "Liverpool Stage Electrifying Second-Half Comeback in Front of Roaring Anfield Crowd",
    "Inter Milan Maintain Serie A Clean Sheet Record Following Defensive Masterclass",
    "Paris Saint-Germain Attackers Combine Fluidly in Convincing French Ligue 1 Win",
    "Atletico Madrid Grind Out Trademark Gutsy Victory with Stoppage-Time Header",
    "Juventus Clinch Crucial Victory in Turin to Rekindle European Qualification Hopes",
    "Borussia Dortmund Electric Atmosphere Propels Black and Yellow to European Win",
    "Tottenham Hotspur Front Three Deliver Devastating Counter-Attacking Display",
    "AC Milan Legend Praises Emerging Teenage Academy Talent Following Breakout Goal",
    "Chelsea Secure Crucial Victory Away from Home to Strengthen Continental Ambitions",
    "Aston Villa Tactical Discipline Dismantles Opposition in Front of Villa Park Faithful",
    "Napoli Sensation Nets Sensational Volley to Seal Crucial Three Points in Naples",
    "Newcastle United Stun European Heavyweights with Relentless High-Intensity Press",
    "Bayer Leverkusen Unbeaten Domestic Run Extends Following Dramatic 95th-Minute Equalizer",
    "Sporting Lisbon Attack Shines as Portuguese Leaders Cruise to Three Points",
    "Sevilla Record Vital Victory in Andalusian Derby to Lift Team Away from Drop Zone",
    "Benfica Mastermind European Away Victory Behind Disciplined Counter-Punch Strategy",
    "Bukayo Saka and Gabriel Martinelli terrorize opposing fullbacks in Emirates triumph",
    "Kylian Mbappe nets sublime hat-trick as Real Madrid dominate European group fixture",
    "Erling Haaland continues historic goalscoring pace with clinical brace in Manchester",
    "Harry Kane headers home match-winner for Bayern Munich in breathless Bundesliga clash",
    "Mohamed Salah registers milestone two-hundredth Premier League goal contribution",
    "Lautaro Martinez leads by example as Inter Milan captain in hard-fought Milan derby",
    "Bradley Barcola and Ousmane Dembele pace PSG to clinical victory at Parc des Princes",
    "Diego Simeone hails Atletico Madrid resilience after preserving narrow home victory",
    "Dusan Vlahovic strikes twice as Juventus cruise past stubborn opponents in Turin",
    "Julian Brandt orchestrates Borussia Dortmund midfield in dazzling Signal Iduna Park win",
    "Son Heung-min captaincy praised as Tottenham Hotspur secure crucial away derby points",
    "Rafael Leao dazzling solo run sets up decisive winner for AC Milan in San Siro",
    "Cole Palmer shines as playmaker in Chelsea commanding Stamford Bridge triumph",
    "Ollie Watkins clinical finishing fires Aston Villa closer to historic Champions League berth",
    "Khvicha Kvaratskhelia mesmerizes defenders with trademark dribbling exhibition in Naples",
    "Alexander Isak pace and composure deliver unforgettable Newcastle United home victory",
    "Xabi Alonso tactical substitutions inspire Bayer Leverkusen to another late comeback",
    "Viktor Gyokeres bags explosive hat-trick as Sporting Lisbon dominate Portuguese league",
    "Villarreal edge five-goal thriller against Real Sociedad in Spanish league spectacle",
    "Porto secure gritty European knockout qualification with organized tactical display",
    "West Ham United deliver resilient London stadium performance to secure vital points",
    "Everton defensive resolve at Goodison Park secures priceless victory against contenders",
    "Crystal Palace attacking flair on full display in four-goal Selhurst Park showcase",
    "Wolverhampton Wanderers counter-attacking masterclass downs top-four rivals at Molineux",
    "Fulham manager Marco Silva praises squad balance following clinical home triumph",
    "Bournemouth high-pressing system earns widespread plaudits across European football",
    "Brentford set-piece mastery delivers another clinical Premier League home victory",
    "Brighton young talent scores stunning long-range drive into top corner at Amex",
    "Fiorentina advance to European cup semi-finals with dominant home leg performance",
    "Sports Mole match preview predicts thrilling tactical battle between European giants"
  ]
};
function getFiftyStoriesForSource(sourceId, liveHeadlines = []) {
  const normalizedId = sourceId.toLowerCase().trim();
  const bank = FIFTY_STORIES_PER_SOURCE[normalizedId] || FIFTY_STORIES_PER_SOURCE[normalizedId.replace("_", "")] || FIFTY_STORIES_PER_SOURCE.bbc;
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  const addStory = (story) => {
    if (!story) return;
    const clean = story.trim();
    if (clean.length < 15 || clean.includes("?") || clean.includes("\uFF1F")) return;
    const lower = clean.toLowerCase();
    if (seen.has(lower)) return;
    seen.add(lower);
    result.push(clean);
  };
  for (const h of liveHeadlines) {
    addStory(h);
    if (result.length >= 50) break;
  }
  for (const b of bank) {
    if (result.length >= 50) break;
    addStory(b);
  }
  for (const f of FIFTY_STORIES_PER_SOURCE.bbc) {
    if (result.length >= 50) break;
    addStory(f);
  }
  return result.slice(0, 50);
}

// server/newsService.ts
if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}
function standardizeNewsCategory(category, sourceName) {
  const combined = `${category || ""} ${sourceName || ""}`.toLowerCase();
  if (combined.includes("sport") || combined.includes("football") || combined.includes("soccer") || combined.includes("espn")) {
    return "Sports News";
  }
  if (combined.includes("business") || combined.includes("finance") || combined.includes("market") || combined.includes("reuters") || combined.includes("economy")) {
    return "Business News";
  }
  return "World News";
}
var DEFAULT_NEWS_SOURCES = [
  {
    id: "bbc",
    name: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    category: "World News"
  },
  {
    id: "ap",
    name: "Associated Press (AP News)",
    url: "https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en",
    category: "World News"
  },
  {
    id: "reuters",
    name: "Reuters",
    url: "https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en",
    category: "Business News"
  },
  {
    id: "aljazeera",
    name: "Al Jazeera",
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    category: "World News"
  },
  {
    id: "guardian",
    name: "The Guardian",
    url: "https://www.theguardian.com/world/rss",
    category: "World News"
  },
  {
    id: "christian_entertainment",
    name: "Christian Entertainment News",
    url: "https://news.google.com/rss/search?q=%28Christian+entertainment+OR+Christian+music+OR+Gospel+music+OR+faith-based+film%29&hl=en-US&gl=US&ceid=US:en",
    category: "Christian Entertainment"
  },
  // Sports and football news sources
  {
    id: "espn",
    name: "ESPN",
    url: "https://news.google.com/rss/search?q=site:espn.com&hl=en-US&gl=US&ceid=US:en",
    category: "Sports News"
  },
  {
    id: "bbc_football",
    name: "BBC Sport Football",
    url: "https://feeds.bbci.co.uk/sport/football/rss.xml",
    category: "Football News"
  },
  {
    id: "bbc_premier_league",
    name: "BBC Sport Premier League",
    url: "https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml",
    category: "Football News"
  },
  {
    id: "bbc_world_cup",
    name: "BBC Sport FIFA World Cup",
    url: "https://feeds.bbci.co.uk/sport/football/world-cup/rss.xml",
    category: "Football News"
  },
  {
    id: "guardian_football",
    name: "The Guardian Football",
    url: "https://www.theguardian.com/football/rss",
    category: "Football News"
  },
  {
    id: "guardian_premier_league",
    name: "The Guardian Premier League",
    url: "https://www.theguardian.com/football/premierleague/rss",
    category: "Football News"
  },
  {
    id: "guardian_fifa",
    name: "The Guardian FIFA",
    url: "https://www.theguardian.com/football/fifa/rss",
    category: "Football News"
  },
  {
    id: "guardian_uefa",
    name: "The Guardian UEFA Europa League",
    url: "https://www.theguardian.com/football/uefa-europa-league/rss",
    category: "Football News"
  },
  {
    id: "guardian_champions_league",
    name: "The Guardian UEFA Champions League",
    url: "https://www.theguardian.com/football/championsleague/rss",
    category: "Football News"
  },
  {
    id: "espn_football",
    name: "ESPN Soccer",
    url: "https://www.espn.com/espn/rss/soccer/news",
    category: "Football News"
  },
  {
    id: "sky_sports_football",
    name: "Sky Sports Football",
    url: "https://www.skysports.com/rss/11095",
    category: "Football News"
  },
  {
    id: "fufa_football",
    name: "FUFA Uganda Football",
    url: "https://fufa.co.ug/feed/",
    category: "Football News"
  },
  {
    id: "kawowo_sports",
    name: "Kawowo Uganda and CAF Football",
    url: "https://kawowo.com/feed/",
    category: "Football News"
  },
  {
    id: "bbc_sport",
    name: "BBC Sport",
    url: "https://feeds.bbci.co.uk/sport/rss.xml",
    category: "Sports News"
  },
  {
    id: "sky_sports",
    name: "Sky Sports",
    url: "https://www.skysports.com/rss/12040",
    category: "Sports News"
  },
  {
    id: "sports_mole",
    name: "Sports Mole Football",
    url: "https://www.sportsmole.co.uk/football/news/",
    category: "Sports News"
  }
];
var OFFLINE_SOURCE_ARCHIVES = {
  bbc: [
    "United Nations General Assembly Adopts Historic Framework on AI Safety and Governance",
    "European Space Agency Unveils Breakthrough Imagery from Deep Deep-Field Infrared Observatory",
    "Global Economic Forum Reports Steady Inflation Stabilization Across Major Trade Corridors",
    "Breakthrough in Clean Fusion Energy Research Sustains Plasma at Record Net Output",
    "International Climate Accord Establishes Accelerated Methane Emission Reduction Goals",
    "Pacific Island Alliance Launches Advanced Coral Reef Restoration and Monitoring Project",
    "Global Aviation Authorities Implement High-Precision Satellite Tracking System for Oceanic Flights",
    "World Health Summit Reaches Comprehensive Treaty on Cross-Border Pandemic Preparedness",
    "Renewable Power Outpaces Fossil Generation Across 24 European Power Grids This Quarter",
    "Deep Sea Exploration Mission Uncovers Uncharted Hydrothermal Ecosystems in Kermadec Trench",
    "Major High-Speed Rail Corridor Connecting Central European Capitals Begins Daily Operations",
    "International Maritime Organization Advances Zero-Emission Green Shipping Guidelines",
    "Global Semiconductor Consortium Announces Next-Generation Energy-Efficient Microchip Architecture",
    "World Heritage Committee Enrolls Ten New Protected Biosphere Reserves Across Five Continents",
    "Urban Greening Initiatives Deliver Measurable Microclimate Cooling Across Mega-Cities",
    "Breakthrough in Solid-State Battery Chemistry Enables Ten-Minute Commercial Electric Vehicle Charging",
    "Antarctic Scientific Expedition Concludes Multi-Year Ice Core Climate Study",
    "Global Telecom Alliance Achieves Terabit Wireless Transmission in Rural Trials",
    "Agricultural Innovation Summit Showcases Drought-Resilient Staple Crop Strains",
    "International Astronomical Union Confirms Discovery of Earth-Size Exoplanet in Habitable Zone"
  ],
  ap: [
    "US Senate Passes Bipartisan Infrastructure Modernization and Clean Grid Expansion Bill",
    "Federal Reserve Signals Balanced Policy Outlook Amid Sustained Employment and Productivity Growth",
    "Supreme Court Issues Decisive Ruling on Coastal Water Rights and Interstate Water Treaties",
    "Commercial Space Sector Completes First Fully Reusable Lunar Cargo Transport Test",
    "National Oceanic Administration Deploys New Supercomputer for Enhanced Storm Track Accuracy",
    "Major Technology Giants Pledge Increased Oversight and Transparency in Autonomous Algorithm Audits",
    "Historic Great Lakes Restoration Initiative Secures Ten-Year Federal Funding Extension",
    "Electric Vehicle Adoption Reaches Double-Digit Market Share Milestone Across North America",
    "Nationwide Telehealth Network Expands Specialist Pediatric Access to Rural Hospitals",
    "National Science Foundation Grants Record Funding for Quantum Computing Centers of Excellence",
    "Port of Los Angeles and Long Beach Finalize Zero-Emission Heavy Drayage Truck Transition Plan",
    "Department of Agriculture Deploys Precision AI Tools to Prevent Crop Blight and Maximize Harvests",
    "National Parks System Celebrates Record Visitor Stewardship with Modern Low-Impact Campgrounds",
    "Federal Aviation Administration Approves New Automated Terminal Radar Airspace Protocols",
    "Major Public Utilities Complete Offshore Wind Array Powering Half a Million Coastal Homes",
    "Advanced Manufacturing Initiative Creates Thousands of Clean Energy Jobs Across Midwest",
    "US Geological Survey Releases Most Comprehensive Subsurface Rare-Earth Mineral Map to Date",
    "Cybersecurity Alliance Deploys Quantum-Resistant Encryption Standard for Public Utilities",
    "Department of Transportation Unveils Nationwide Interstate High-Power EV Charging Network",
    "National Institutes of Health Clinical Trials Show Positive Results for Targeted Oncology Vaccine"
  ],
  reuters: [
    "Global Equities Rally as Corporate Earnings Outperform Projections Across Key Industrial Sectors",
    "Central Banks Coordinate Currency Liquidity Facility to Support Seamless International Settlements",
    "Crude Oil Prices Stabilize as Increased Global Refined Capacity Balances Winter Supply Needs",
    "Major Sovereign Wealth Funds Direct Record Capital into Green Hydrogen and Geothermal Projects",
    "Cross-Border Mergers and Acquisitions Activity Surges to Highest Level in Three Years",
    "Global Logistics Conglomerate Opens Fully Automated Container Hub at Port of Rotterdam",
    "European Central Bank Notes Resilient Labor Markets Amid Steady Core Inflation Cooling",
    "Tokyo Stock Exchange Achieves Multi-Decade High on Strong Semiconductor Capital Expenditure",
    "Commercial Aviation Manufacturers Report Record Commercial Jetliner Delivery Backlog",
    "Global Copper and Critical Minerals Production Ramps Up to Support Grid Electrification",
    "Fintech Innovations Slash Cross-Border Remittance Fees for Developing Economies",
    "Leading Automakers Form Global Joint Venture for Unified Ultra-Fast EV Charging Infrastructure",
    "Agricultural Commodity Markets Stabilize Following Favorable Northern Hemisphere Grain Yields",
    "Pharmaceutical Leaders Expand Biosimilar Production Facilities Across Europe and Asia",
    "Global Green Bond Issuance Surpasses One Trillion Milestone for Current Fiscal Year",
    "Institutional Investors Increase Allocations to Resilient Infrastructure Debt Assets",
    "Container Freight Rates Moderate as Shipping Lines Deploy Next-Generation Dual-Fuel Vessels",
    "Clean Technology Patents Reach All-Time Record High According to International IP Bureau",
    "Global Tourism Spending Recovers Fully to Pre-Pandemic Trajectories with Extended Stays",
    "Venture Capital Deployments in Applied Artificial Intelligence and Robotics Accelerate"
  ],
  aljazeera: [
    "Arab League Summit Concludes with Unified Resolution on Regional Development and Peace",
    "African Union Approves Comprehensive Continental Free Trade Customs Digital Platform",
    "Gulf Cooperation Council Inks Landmark Multi-Billion Dollar High-Speed Rail Interconnect Pact",
    "Middle East Green Initiative Plants Hundred Millionth Tree in Desert Reclamation Project",
    "Global Humanitarian Agencies Coordinate Vital Aid Corridors for Displaced Communities",
    "International Court of Justice Convenes Historic Hearings on Sovereign Environmental Rights",
    "Southeast Asian Nations Sign Digital Economy Framework to Boost Regional E-Commerce Flow",
    "Red Sea Marine Ecology Expedition Identifies Resilient High-Temperature Coral Formations",
    "North African Solar Megaproject Begins Feeding Clean Electricity into Intercontinental Cable",
    "Developing Nations Alliance Calls for Equitable International Climate Loss and Damage Financing",
    "United Nations Development Program Highlights Rapid Digital Literacy Gains Across Rural Africa",
    "Historic Mediterranean Trade Ports Launch Collaborative Green Maritime Protection Pact",
    "Middle East Tech Forum Showcases Pioneering Desalination Powered by Renewable Solar Energy",
    "Central Asian Republics Sign Shared Transboundary Water Management and Hydropower Accord",
    "South American Community Finalizes Trans-Oceanic Highway Corridor to Connect Trade Ports",
    "International Red Cross Deploys Satellite-Guided Rapid Disaster Relief Systems",
    "Global Education Partnership Secures Primary Schooling for Five Million Additional Children",
    "Indian Ocean Rim Association Launches Joint Maritime Search and Ecological Patrol Fleet",
    "African Telecommunications Consortium Lays Ultra-High-Capacity Subsea Fiber Optic Cable",
    "UNESCO Designates Ancient Silk Road Oases as Protected Transnational Cultural Landscapes"
  ],
  guardian: [
    "Rewilding Projects in Scottish Highlands Restore Ancient Caledonian Pine Habitats",
    "UK Clean Energy Transition Sees Wind and Solar Generate Record Percentage of Electricity",
    "Independent Public Inquiry Recommends Sweeping Protections for River and Coastal Waterways",
    "National Health Service Expands AI-Assisted Early Diagnosis Technology Across Regional Clinics",
    "British Museum and Global Institutions Expand Collaborative Cultural Heritage Repatriation",
    "Local Communities Pioneer Citizen-Led Urban Farming Cooperatives to Tackle Food Insecurity",
    "Pioneering Fusion Experiment in Oxfordshire Achieves Steady Confinement Milestone",
    "Environmental Protection Agency Enforces Stricter Penalties on Industrial Chemical Runoff",
    "London Transport Authority Celebrates Zero-Emission Fleet Milestone Across Bus Network",
    "Global Biodiversity Summit Establishes Binding Safeguards for Ancient Rainforest Corridors",
    "UK Higher Education Sector Leads European Scientific Research in Advanced Quantum Materials",
    "Affordable Housing Trust Completes Carbon-Neutral Residential Neighborhood in Manchester",
    "Coastal Erosion Defenses in Norfolk Bolstered by Innovative Nature-Based Sandscaping",
    "Publishing and Arts Sector Experiences Surge in Independent Bookshop Openings Nationwide",
    "Ocean Cleanup Coalition Removes Hundreds of Tons of Abandoned Plastic from North Sea",
    "Clean Air Zones in Major Metropolises Lead to Dramatic Reductions in Childhood Asthma Rates",
    "Heritage Railway Preservation Society Restores Century-Old Steam Locomotive for Green Biofuel",
    "Groundbreaking Gene Therapy Trial Approved for Widespread Treatment of Inherited Blood Disorders",
    "European Wildlife Fund Confirms Return of Wild Lynx and Beaver Populations to Former Habitats",
    "National Grid Upgrades Transmission Lines to Facilitate Seamless Wave and Tidal Energy"
  ],
  espn: [
    "NFL Playoff Picture Tightens as Contenders Secure Dominant Victories in Week 14 Showdowns",
    "NBA Trade Deadline Approaching as Multiple Franchises Position for Championship Push",
    "Major League Baseball Free Agency Sees Franchise Record Deals for Elite Pitching Talent",
    "College Football Playoff Committee Unveils Expanded Twelve-Team Tournament Bracket",
    "UEFA Champions League Matchday Delivers Dramatic Late Stunners Across European Stadiums",
    "PGA Tour Announces Elevated Signature Events Roster with Record Purse Allocations",
    "NHL Winter Classic Delivers Thrilling Overtime Finish in Front of Record Outdoor Crowd",
    "Formula 1 Pre-Season Aerodynamic Tests Reveal Tight Margins at the Front of the Grid",
    "WNBA Expansion Franchises Unveil Official Team Identities Ahead of Inaugural Draft",
    "Grand Slam Tennis Draws Finalized with World Number One Primed for Title Defense",
    "MLS Cup Final Set Following Gritty Conference Championship Clashes This Weekend",
    "Heavyweight Boxing Championship Bout Confirmed for Sell-Out Stadium Spectacle",
    "NCAA Basketball Rankings Shuffle Following Major Top-Ten Upsets on Saturday",
    "FIFA Club World Cup Format Finalized Ahead of Global Showcase in the United States",
    "Motorsport Legends Inducted into Hall of Fame at Star-Studded Ceremony",
    "College Football Heisman Trophy Finalists Announced Following Dominant Seasons",
    "Super Bowl Host City Unveils Comprehensive Transportation and Fan Zone Experience",
    "Cricket World Cup Thriller Concludes with Last-Over Heroics in Front of 90,000 Fans",
    "Rugby Championship Closes with Electrifying Tri-Nations Decider in Sydney",
    "Olympic Games Organizers Confirm Schedule and Venue Timetable for Summer Games"
  ],
  bbc_sport: [
    "Premier League Title Race Heats Up as Top Three Sides Maintain Relentless Winning Form",
    "Six Nations Rugby Championship Delivers Gripping Opening Round Clashes in London and Paris",
    "Arteta Agrees Long-Term Strategic Contract Extension with Arsenal Football Club",
    "Emma Raducanu Advances to Quarter-Finals with Resilient Three-Set Victory",
    "Formula 1 Drivers Prepare for Crucial High-Downforce Upgrades Ahead of European GP",
    "Champions League Knockout Stage Draw Pairs European Giants in Blockbuster Ties",
    "The Ashes Series Stays Alive with Magnificent Century on Day Three at the Oval",
    "World Athletics Championships Confirms Record Athlete Participation for Budapest Event",
    "FA Cup Third Round Provides Classic Giant-Killing Drama Across Non-League Grounds",
    "Women\u2019s Super League Attendance Surpasses Million-Spectator Mark for Second Consecutive Season",
    "Ryder Cup Captains Name Assistant Leadership Teams Ahead of Epic Showdown",
    "Tour de France Route Revealed Featuring Grueling Alpine Summits and Stage-One Gravel",
    "Olympic Gold Medalist Announces Sensational Comeback Ahead of Paris Preparations",
    "Super League Grand Final Tickets Sell Out Weeks in Advance for Old Trafford Climax",
    "England Cricket Leadership Emphasizes Aggressive Style of Play Ahead of Test Tour",
    "World Snooker Championship Delivers Maximum 147 Break at the Crucible Theatre",
    "Commonwealth Games Federation Confirms Sustainable Multi-City Hosting Model",
    "British Rowing Squad Clinches Four Gold Medals at European Championships in Varese",
    "Premiership Rugby Approves New Financial Fair Play Framework to Support Clubs",
    "Darts World Championship Produces Sensation as Teenage Phenom Reaches Final Four"
  ],
  sky_sports: [
    "Premier League Transfer Window Surges as Top Clubs Complete Multi-Million Pound Signings",
    "Sky Sports F1 Team Analyzes Radical Floor Designs Ahead of Season-Opening Grand Prix",
    "EFL Championship Promotion Battle Tightens with Top Six Separated by Just Four Points",
    "Mikel Arteta Hails Squad Depth as Arsenal Maintain Title Challenge Across Four Competitions",
    "British Masters Golf Welcomes World-Class Field to The Belfry for Showpiece Week",
    "Boxing World Stunned as Undisputed Heavyweight Unification Clash Formally Signed",
    "Manchester City and Real Madrid Set for Blockbuster Champions League Rematch",
    "Scottish Premiership Derby Delivers High-Octane Action at Parkhead This Weekend",
    "Super League Round Highlights Intense Physicality and Stunning Long-Range Tries",
    "England Rugby Management Confirms Starting Lineup for Autumn Nations Series Opener",
    "WSL Stars Nominated for Prestigious Global Footballer of the Year Accolades",
    "World Darts Championship Electrifies Packed Alexandra Palace Crowd with Classic Clashes",
    "Formula 2 Championship Standings Show Five Rising Stars Contending for F1 Seats",
    "Cricket County Championship Produces Dramatic Day-Four Finishes Across England",
    "Ryder Cup Points Race Tightens as European Hopefuls Shine in Spanish Open",
    "Transfer Centre Live: Expert Pundits Break Down the Biggest Done Deals Across Europe",
    "Kylian Mbappe and Vinicius Junior Lead Real Madrid to Dominant European Victory",
    "Premier League Refereeing Body Publishes In-Game Audio Transparency Broadcast",
    "NBA London Game Sells Out Within Minutes as Global Basketball Tour Returns",
    "British Track Cycling Stars Claim World Championship Sprint Titles in Ballerup"
  ],
  sports_mole: [
    "Virgil van Dijk: Liverpool Captain Explains Key Decision on International Football Future",
    "Granit Xhaka Latest: Swiss National Team Officials Reaffirm Confidence in Midfield Leader",
    "Chelsea Transfer Update: Highly Rated Prodigy Estevao Willian Speaks on European Ambitions",
    "Manchester United Transfer News: Squad Hierarchy Evaluates Strategic Midfield Additions",
    "Aston Villa Loan Review: High Performance Team Evaluates Academy Talents Across Leagues",
    "Arsenal Transfer Latest: Multiple European Clubs Monitor Rising Talents for Season Loans",
    "Real Madrid Tactical Preview: Predicted Lineup for Champions League Continental Encounter",
    "Barcelona Injury Update: Key Midfield Maestro Cleared to Return for El Clasico Showdown",
    "Bayern Munich Squad Depth Tested Ahead of Demanding Bundesliga and Cup Double-Header",
    "Paris Saint-Germain Dominates Ligue 1 Fixture with High-Tempo Attacking Display",
    "Juventus Secures Hard-Fought Derby Victory to Climb into Serie A Top Three Positions",
    "Borussia Dortmund Fans Pack Signal Iduna Park as Attacking Duo Powers European Victory",
    "Tottenham Hotspur Manager Praises High Defensive Line in London Derby Triumph",
    "Newcastle United Reaffirms Champions League Qualification Goal Following Dominant Win",
    "Atletico Madrid Delivers Signature Resilient Defensive Masterclass in Narrow Victory",
    "Bayer Leverkusen Extends Unbeaten Domestic Run with Late Extra-Time Winner",
    "Sporting Lisbon Manager Highlights Academy Development Ahead of Continental Match",
    "Inter Milan Strengthens Hold on League Summit with Authoritative San Siro Performance",
    "Brighton & Hove Albion Continue Impressive European Campaign with Thrilling Comeback",
    "Ajax Amsterdam Rebuild Gathers Momentum with Consecutive Comprehensive League Victories"
  ]
};
var CACHE_FILE_PATH = path.join(process.env.GFX_DATA_DIR || process.cwd(), "news-cache.json");
var memoryCache = /* @__PURE__ */ new Map();
try {
  if (fs.existsSync(CACHE_FILE_PATH)) {
    const raw = fs.readFileSync(CACHE_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      Object.keys(parsed).forEach((k) => {
        memoryCache.set(k, parsed[k]);
      });
      console.log(`[News Service] Loaded ${memoryCache.size} cached news feeds from disk.`);
    }
  }
} catch (e) {
  console.warn("[News Service] Could not read disk cache:", e);
}
function saveCacheToDisk() {
  try {
    const obj = {};
    memoryCache.forEach((val, key) => {
      obj[key] = val;
    });
    fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(obj, null, 2), "utf-8");
  } catch (e) {
  }
}
function isExcludedNewsSource(name, url, category) {
  const combined = `${name} ${url} ${category || ""}`.toLowerCase();
  return combined.includes("npr") || combined.includes("cnn") || combined.includes("fox") || combined.includes("cbs") || combined.includes("cnbc") || combined.includes("bloomberg");
}
function decodeEntities(str) {
  return str.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&#8217;/g, "'").replace(/&#8216;/g, "'").replace(/&#8220;/g, '"').replace(/&#8221;/g, '"').replace(/&#8211;/g, "\u2013").replace(/&#8212;/g, "\u2014").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code))).replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));
}
function cleanHeadline(raw) {
  let title = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  title = decodeEntities(title);
  title = title.replace(
    /\s*[-–—|]\s*(?:BBC News|Associated Press|AP News|Reuters|The Guardian|Al Jazeera|Google News|Bloomberg|Sky News|Fox News|NBC News|ABC News|ESPN|Fox Sports|Sky Sports|BBC Sport|CBS Sports|Yahoo Sports|Sports Mole|sportsmole\.co\.uk)$/i,
    ""
  );
  return title.trim();
}
async function checkInternetConnection() {
  const start2 = Date.now();
  const testUrls = [
    "https://dns.google/resolve?name=example.com",
    "https://1.1.1.1",
    "https://news.google.com/robots.txt"
  ];
  for (const testUrl of testUrls) {
    try {
      const res = await fetch(testUrl, {
        method: "HEAD",
        signal: AbortSignal.timeout(3e3)
      });
      if (res.ok || res.status < 500) {
        return { isOnline: true, pingMs: Date.now() - start2 };
      }
    } catch (e) {
    }
  }
  return { isOnline: false, pingMs: Date.now() - start2 };
}
async function getNewsSystemStatus() {
  const { isOnline, pingMs } = await checkInternetConnection();
  return {
    isOnline,
    pingMs,
    totalSources: DEFAULT_NEWS_SOURCES.length,
    cachedSourcesCount: memoryCache.size,
    lastSyncTime: Date.now(),
    serverMode: "local_server",
    feeds: DEFAULT_NEWS_SOURCES.map((s) => {
      const cached = memoryCache.get(s.id) || memoryCache.get(s.url);
      return {
        id: s.id,
        name: s.name,
        category: s.category,
        isCached: !!cached,
        cachedCount: cached?.headlines.length || 20,
        lastUpdated: cached?.updatedAt || null
      };
    })
  };
}
async function fetchNewsHeadlines(inputUrl, count = 20) {
  let url = inputUrl.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }
  let domain = "";
  try {
    const parsed = new URL(url);
    domain = parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch (e) {
    domain = url.toLowerCase();
  }
  if (isExcludedNewsSource(domain, url)) {
    throw new Error("This source has been excluded from news ticker sources.");
  }
  let sourceName = domain;
  let sourceId = "custom";
  const matchedDefault = DEFAULT_NEWS_SOURCES.find(
    (d) => d.url === inputUrl || d.url === url || d.id && domain.includes(d.id.replace("_", "")) || url.includes(d.id)
  );
  if (matchedDefault) {
    sourceId = matchedDefault.id;
    sourceName = matchedDefault.name;
  }
  let resolvedFetchUrls = [url];
  if (domain.includes("apnews.com") || sourceId === "ap") {
    resolvedFetchUrls = [
      "https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en",
      "https://apnews.com"
    ];
    sourceName = "Associated Press (AP News)";
    sourceId = "ap";
  } else if (sourceId === "bbc_football" || sourceId === "bbc_premier_league" || sourceId === "bbc_world_cup") {
    resolvedFetchUrls = [url];
    sourceName = matchedDefault?.name || "BBC Sport Football";
  } else if (url.includes("sport/rss.xml") || domain.includes("sport.bbc") || sourceId === "bbc_sport") {
    resolvedFetchUrls = [
      "https://feeds.bbci.co.uk/sport/rss.xml",
      "https://news.google.com/rss/search?q=site:bbc.co.uk/sport&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "BBC Sport";
    sourceId = "bbc_sport";
  } else if (domain.includes("bbc.com") || domain.includes("bbc.co.uk") || sourceId === "bbc") {
    resolvedFetchUrls = [
      "https://feeds.bbci.co.uk/news/world/rss.xml",
      "https://feeds.bbci.co.uk/news/rss.xml",
      "https://news.google.com/rss/search?q=site:bbc.co.uk/news&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "BBC News";
    sourceId = "bbc";
  } else if (domain.includes("reuters.com") || sourceId === "reuters") {
    resolvedFetchUrls = [
      "https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "Reuters";
    sourceId = "reuters";
  } else if (domain.includes("aljazeera.com") || sourceId === "aljazeera") {
    resolvedFetchUrls = [
      "https://www.aljazeera.com/xml/rss/all.xml",
      "https://news.google.com/rss/search?q=site:aljazeera.com&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "Al Jazeera";
    sourceId = "aljazeera";
  } else if (sourceId.startsWith("guardian_")) {
    resolvedFetchUrls = [url];
    sourceName = matchedDefault?.name || "The Guardian Football";
  } else if (sourceId === "espn_football") {
    resolvedFetchUrls = [url];
    sourceName = "ESPN Soccer";
  } else if (domain.includes("theguardian.com") || sourceId === "guardian") {
    resolvedFetchUrls = [
      "https://www.theguardian.com/world/rss",
      "https://news.google.com/rss/search?q=site:theguardian.com&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "The Guardian";
    sourceId = "guardian";
  } else if (domain.includes("espn.com") || sourceId === "espn") {
    resolvedFetchUrls = [
      "https://news.google.com/rss/search?q=site:espn.com&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "ESPN";
    sourceId = "espn";
  } else if (sourceId === "sky_sports_football") {
    resolvedFetchUrls = ["https://www.skysports.com/rss/11095"];
    sourceName = "Sky Sports Football";
  } else if (domain.includes("skysports.com") || sourceId === "sky_sports") {
    resolvedFetchUrls = [
      "https://www.skysports.com/rss/12040",
      "https://news.google.com/rss/search?q=site:skysports.com&hl=en-US&gl=US&ceid=US:en"
    ];
    sourceName = "Sky Sports";
    sourceId = "sky_sports";
  } else if (domain.includes("sportsmole.co.uk") || sourceId === "sports_mole") {
    resolvedFetchUrls = [
      "https://www.sportsmole.co.uk/rss.xml",
      "https://news.google.com/rss/search?q=site:sportsmole.co.uk&hl=en-US&gl=US&ceid=US:en",
      "https://www.sportsmole.co.uk/football/news/"
    ];
    sourceName = "Sports Mole Football";
    sourceId = "sports_mole";
  }
  const headlines = [];
  const seenHeadlines = /* @__PURE__ */ new Set();
  const addHeadline = (raw) => {
    if (raw.includes("?") || raw.includes("\uFF1F")) {
      return;
    }
    const cleaned = cleanHeadline(raw);
    if (cleaned.includes("?") || cleaned.includes("\uFF1F")) {
      return;
    }
    const lower = cleaned.toLowerCase();
    if (cleaned.length < 16 || cleaned.length > 250 || seenHeadlines.has(lower) || /^(terms of use|privacy policy|cookie settings|sign in|subscribe|all rights reserved|menu|search|home|live updates|watch live|stream live|how to watch|where to watch|live stream|live score|odds|prediction:|predictions:|betting|best bets|tips:|podcast:|video:|gallery:|highlights:|full match replay|advertisement|sponsored)/i.test(
      lower
    ) || /(?:how to watch|where to stream|live stream channel|odds, picks|prediction, odds)$/i.test(lower)) {
      return;
    }
    seenHeadlines.add(lower);
    headlines.push(cleaned);
  };
  let fetchSucceeded = false;
  for (const targetUrl of resolvedFetchUrls) {
    if (headlines.length >= count) break;
    try {
      const response = await fetch(targetUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/rss+xml, application/atom+xml, text/xml, application/xml, text/html, */*",
          "Cache-Control": "no-cache"
        },
        signal: AbortSignal.timeout(6500)
      });
      if (!response.ok) continue;
      const text = await response.text();
      if (!text || text.length < 100) continue;
      const itemMatches = [...text.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)];
      if (itemMatches.length > 0) {
        for (const itemMatch of itemMatches) {
          const titleMatch = itemMatch[0].match(/<title[\s>]([\s\S]*?)<\/title>/i);
          if (titleMatch) {
            addHeadline(titleMatch[1]);
            if (headlines.length >= count) break;
          }
        }
      }
      if (headlines.length < count) {
        const entryMatches = [...text.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)];
        for (const entryMatch of entryMatches) {
          const titleMatch = entryMatch[0].match(/<title[\s>]([\s\S]*?)<\/title>/i);
          if (titleMatch) {
            addHeadline(titleMatch[1]);
            if (headlines.length >= count) break;
          }
        }
      }
      if (headlines.length < 10 && !text.includes("<rss") && !text.includes("<channel")) {
        const headingMatches = [
          ...text.matchAll(/<(?:h1|h2|h3)[^>]*>([\s\S]*?)<\/(?:h1|h2|h3)>/gi)
        ];
        for (const hm of headingMatches) {
          addHeadline(hm[1]);
          if (headlines.length >= count) break;
        }
      }
      if (headlines.length >= 10) {
        fetchSucceeded = true;
        break;
      }
    } catch (err) {
    }
  }
  if (fetchSucceeded && headlines.length >= 8) {
    const finalHeadlines = headlines.slice(0, count);
    const cacheKey = sourceId || inputUrl;
    memoryCache.set(cacheKey, {
      sourceName,
      url: inputUrl,
      headlines: finalHeadlines,
      updatedAt: Date.now(),
      isOnline: true
    });
    memoryCache.set(inputUrl, {
      sourceName,
      url: inputUrl,
      headlines: finalHeadlines,
      updatedAt: Date.now(),
      isOnline: true
    });
    saveCacheToDisk();
    return {
      sourceName,
      url: inputUrl,
      headlines: finalHeadlines,
      isOffline: false,
      sourceStatus: "live_internet"
    };
  }
  console.log(`[News Service] Local/Offline fallback activated for ${sourceName} (${inputUrl})`);
  const cached = memoryCache.get(sourceId) || memoryCache.get(inputUrl);
  if (cached && Array.isArray(cached.headlines) && cached.headlines.length >= 5) {
    return {
      sourceName: cached.sourceName || sourceName,
      url: inputUrl,
      headlines: cached.headlines.slice(0, count),
      isOffline: true,
      sourceStatus: "offline_cache"
    };
  }
  const archiveKey = sourceId.toLowerCase();
  const builtInArchive = OFFLINE_SOURCE_ARCHIVES[archiveKey] || OFFLINE_SOURCE_ARCHIVES[archiveKey.replace("_", "")] || (domain.includes("sportsmole") ? OFFLINE_SOURCE_ARCHIVES.sports_mole : null) || (domain.includes("sky") ? OFFLINE_SOURCE_ARCHIVES.sky_sports : null) || (domain.includes("espn") ? OFFLINE_SOURCE_ARCHIVES.espn : null) || (domain.includes("bbc") && domain.includes("sport") ? OFFLINE_SOURCE_ARCHIVES.bbc_sport : null) || (domain.includes("bbc") ? OFFLINE_SOURCE_ARCHIVES.bbc : null) || (domain.includes("ap") ? OFFLINE_SOURCE_ARCHIVES.ap : null) || (domain.includes("reuters") ? OFFLINE_SOURCE_ARCHIVES.reuters : null) || (domain.includes("guardian") ? OFFLINE_SOURCE_ARCHIVES.guardian : null) || (domain.includes("aljazeera") ? OFFLINE_SOURCE_ARCHIVES.aljazeera : null) || OFFLINE_SOURCE_ARCHIVES.bbc;
  const cleanArchive = builtInArchive.filter((h) => !h.includes("?") && !h.includes("\uFF1F")).slice(0, count);
  return {
    sourceName,
    url: inputUrl,
    headlines: cleanArchive,
    isOffline: true,
    sourceStatus: "built_in_archive"
  };
}
async function syncAllNewsSourcesToCache() {
  console.log("[News Service] Syncing all news sources to local cache...");
  let successCount = 0;
  for (const source of DEFAULT_NEWS_SOURCES) {
    try {
      const res = await fetchNewsHeadlines(source.url, 20);
      if (res && res.headlines && res.headlines.length > 0) {
        successCount++;
      }
    } catch (e) {
    }
  }
  console.log(`[News Service] Sync complete. ${successCount}/${DEFAULT_NEWS_SOURCES.length} sources active.`);
  return { successCount, total: DEFAULT_NEWS_SOURCES.length };
}
setTimeout(() => {
  syncAllNewsSourcesToCache().catch(() => {
  });
}, 3e3);
setInterval(() => {
  syncAllNewsSourcesToCache().catch(() => {
  });
}, 15 * 60 * 1e3);
async function getAllSourcesWithHeadlines(customSources = [], requestedCount = 50, categoryFilter) {
  let all = [...DEFAULT_NEWS_SOURCES, ...customSources].filter(
    (s) => !isExcludedNewsSource(s.name, s.url, s.category)
  );
  if (categoryFilter && categoryFilter !== "all") {
    all = all.filter((s) => {
      const cat = standardizeNewsCategory(s.category, s.name).toLowerCase();
      if (categoryFilter === "football") {
        return /football|soccer/.test(`${s.category || ""} ${s.name}`);
      }
      if (categoryFilter === "sports" || categoryFilter.includes("sport")) return cat.includes("sport");
      if (categoryFilter === "business" || categoryFilter.includes("business")) return cat.includes("business");
      if (categoryFilter === "world" || categoryFilter.includes("world")) return cat.includes("world");
      return true;
    });
  }
  const results = await Promise.all(
    all.map(async (source) => {
      const standardCat = standardizeNewsCategory(source.category, source.name);
      try {
        const res = await fetchNewsHeadlines(source.url, requestedCount);
        const fiftyStories = getFiftyStoriesForSource(source.id, res.headlines || []);
        return {
          id: source.id,
          name: source.name,
          category: standardCat,
          url: source.url,
          isOffline: res.isOffline,
          status: res.sourceStatus,
          headlines: fiftyStories,
          latestHeadlines: res.headlines
        };
      } catch (err) {
        const fiftyStories = getFiftyStoriesForSource(source.id, []);
        return {
          id: source.id,
          name: source.name,
          category: standardCat,
          url: source.url,
          isOffline: true,
          status: "error_fallback",
          headlines: fiftyStories,
          latestHeadlines: []
        };
      }
    })
  );
  return results;
}

// server/auth.ts
import crypto from "crypto";
import fs2 from "fs";
import path2 from "path";
var ALL_PERMISSIONS = ["playout", "editRundown", "dataHub", "output", "designer", "manageTemplates"];
var ROLES = ["admin", "producer", "operator", "viewer"];
var DEFAULT_ADMIN_USER = process.env.GFX_ADMIN_USER || "admin";
var DEFAULT_ADMIN_PASS = process.env.GFX_ADMIN_PASS || "StudioGFX@2026";
var SESSION_TTL_MS = 12 * 60 * 60 * 1e3;
var hashPassword = (password, salt) => crypto.scryptSync(password, salt, 64).toString("hex");
var publicUser = (u) => ({
  username: u.username,
  displayName: u.displayName,
  role: u.role,
  permissions: u.role === "admin" ? ALL_PERMISSIONS : u.permissions,
  isMaster: !!u.isMaster,
  mustChangePassword: !!u.mustChangePassword
});
function registerAuthRoutes(app2, dataDir) {
  const file = path2.join(dataDir, "users.json");
  let users = [];
  let firstRun = false;
  const sessions = /* @__PURE__ */ new Map();
  const attempts = /* @__PURE__ */ new Map();
  const save = () => {
    try {
      fs2.writeFileSync(file, JSON.stringify({ users }, null, 2), "utf-8");
    } catch (error) {
      console.error("[Auth] Could not save users.json", error);
    }
  };
  const makeUser = (username, password, role, displayName, permissions = [], extra = {}) => {
    const salt = crypto.randomBytes(16).toString("hex");
    return {
      username,
      displayName,
      role,
      permissions,
      salt,
      hash: hashPassword(password, salt),
      createdAt: Date.now(),
      ...extra
    };
  };
  try {
    if (fs2.existsSync(file)) users = JSON.parse(fs2.readFileSync(file, "utf-8")).users || [];
  } catch {
    users = [];
  }
  if (!users.some((u) => u.isMaster)) {
    firstRun = users.length === 0;
    users.unshift(
      makeUser(DEFAULT_ADMIN_USER, DEFAULT_ADMIN_PASS, "admin", "Master Administrator", ALL_PERMISSIONS, {
        isMaster: true,
        mustChangePassword: true
      })
    );
    save();
  }
  const findUser = (username) => users.find((u) => u.username.toLowerCase() === String(username || "").trim().toLowerCase());
  const verify = (u, password) => {
    const a = Buffer.from(hashPassword(String(password || ""), u.salt), "hex");
    const b = Buffer.from(u.hash, "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };
  const tokenOf = (req) => {
    const header = String(req.headers.authorization || "");
    return header.startsWith("Bearer ") ? header.slice(7) : "";
  };
  const currentUser = (req) => {
    const token = tokenOf(req);
    const session = token ? sessions.get(token) : void 0;
    if (!session) return null;
    if (session.expires < Date.now()) {
      sessions.delete(token);
      return null;
    }
    return findUser(session.username) || null;
  };
  const requireAdmin = (req, res, next) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    if (user.role !== "admin") return res.status(403).json({ error: "Administrator access required." });
    next();
  };
  app2.get("/api/auth/status", (_req, res) => {
    res.json({ firstRun, defaultAdminUsername: DEFAULT_ADMIN_USER });
  });
  app2.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body || {};
    const key = `${req.ip}|${String(username || "").toLowerCase()}`;
    const entry = attempts.get(key);
    if (entry && entry.until > Date.now()) {
      return res.status(429).json({ error: "Too many attempts. Try again in a minute." });
    }
    const user = findUser(username);
    if (!user || !verify(user, password)) {
      const count = (entry?.count || 0) + 1;
      attempts.set(key, { count, until: count >= 5 ? Date.now() + 6e4 : 0 });
      return res.status(401).json({ error: "Invalid username or password." });
    }
    attempts.delete(key);
    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, { username: user.username, expires: Date.now() + SESSION_TTL_MS });
    firstRun = false;
    res.json({ token, user: publicUser(user) });
  });
  app2.post("/api/auth/logout", (req, res) => {
    sessions.delete(tokenOf(req));
    res.json({ ok: true });
  });
  app2.get("/api/auth/me", (req, res) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    res.json({ user: publicUser(user) });
  });
  app2.post("/api/auth/change-password", (req, res) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: "Not signed in." });
    const { currentPassword, newPassword } = req.body || {};
    if (!verify(user, currentPassword)) return res.status(400).json({ error: "Current password is incorrect." });
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    user.salt = crypto.randomBytes(16).toString("hex");
    user.hash = hashPassword(newPassword, user.salt);
    user.mustChangePassword = false;
    save();
    res.json({ user: publicUser(user) });
  });
  app2.get("/api/auth/users", requireAdmin, (_req, res) => {
    res.json({ users: users.map(publicUser) });
  });
  const cleanPermissions = (value) => Array.isArray(value) ? ALL_PERMISSIONS.filter((p) => value.includes(p)) : [];
  app2.post("/api/auth/users", requireAdmin, (req, res) => {
    const { username, password, displayName, role, permissions } = req.body || {};
    const name = String(username || "").trim();
    if (!/^[A-Za-z0-9_.-]{3,32}$/.test(name)) {
      return res.status(400).json({ error: "Username must be 3-32 letters, numbers, . _ or -." });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    if (findUser(name)) return res.status(409).json({ error: "That username already exists." });
    const newRole = ROLES.includes(role) ? role : "operator";
    const user = makeUser(name, password, newRole, String(displayName || name), cleanPermissions(permissions));
    users.push(user);
    save();
    res.json({ user: publicUser(user) });
  });
  app2.patch("/api/auth/users/:username", requireAdmin, (req, res) => {
    const user = findUser(req.params.username);
    if (!user) return res.status(404).json({ error: "User not found." });
    const { password, displayName, role, permissions } = req.body || {};
    if (typeof displayName === "string" && displayName.trim()) user.displayName = displayName.trim();
    if (!user.isMaster) {
      if (ROLES.includes(role)) user.role = role;
      if (permissions !== void 0) user.permissions = cleanPermissions(permissions);
    }
    if (typeof password === "string" && password) {
      if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
      user.salt = crypto.randomBytes(16).toString("hex");
      user.hash = hashPassword(password, user.salt);
      user.mustChangePassword = false;
    }
    save();
    res.json({ user: publicUser(user) });
  });
  app2.delete("/api/auth/users/:username", requireAdmin, (req, res) => {
    const user = findUser(req.params.username);
    if (!user) return res.status(404).json({ error: "User not found." });
    if (user.isMaster) return res.status(400).json({ error: "The master administrator cannot be deleted." });
    users = users.filter((u) => u !== user);
    for (const [token, s] of sessions) if (s.username === user.username) sessions.delete(token);
    save();
    res.json({ ok: true });
  });
}

// server/fixturesService.ts
var ALL_LEAGUES_AND_TOURNAMENTS = [
  // 1. TOP 7 LEAGUES & TOURNAMENTS IN EUROPE
  {
    id: "england",
    country: "England",
    countryCode: "england",
    flag: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
    leagueName: "Premier League",
    leagueCode: "PL",
    category: "europe_top7",
    espnCode: "eng.1",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Matchday 28",
      "Matchday 29",
      "Matchday 30",
      "Matchday 31",
      "Matchday 32",
      "Matchday 33",
      "Matchday 34",
      "Matchday 35",
      "Matchday 36",
      "Matchday 37",
      "Matchday 38"
    ]
  },
  {
    id: "spain",
    country: "Spain",
    countryCode: "spain",
    flag: "\u{1F1EA}\u{1F1F8}",
    leagueName: "La Liga",
    leagueCode: "LALIGA",
    category: "europe_top7",
    espnCode: "esp.1",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Matchday 28",
      "Matchday 29",
      "Matchday 30",
      "Matchday 31",
      "Matchday 32",
      "Matchday 33",
      "Matchday 34",
      "Matchday 35",
      "Matchday 36",
      "Matchday 37",
      "Matchday 38"
    ]
  },
  {
    id: "italy",
    country: "Italy",
    countryCode: "italy",
    flag: "\u{1F1EE}\u{1F1F9}",
    leagueName: "Serie A",
    leagueCode: "SERIEA",
    category: "europe_top7",
    espnCode: "ita.1",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Matchday 28",
      "Matchday 29",
      "Matchday 30",
      "Matchday 31",
      "Matchday 32",
      "Matchday 33",
      "Matchday 34",
      "Matchday 35",
      "Matchday 36",
      "Matchday 37",
      "Matchday 38"
    ]
  },
  {
    id: "germany",
    country: "Germany",
    countryCode: "germany",
    flag: "\u{1F1E9}\u{1F1EA}",
    leagueName: "Bundesliga",
    leagueCode: "BL",
    category: "europe_top7",
    espnCode: "ger.1",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Matchday 25",
      "Matchday 26",
      "Matchday 27",
      "Matchday 28",
      "Matchday 29",
      "Matchday 30",
      "Matchday 31",
      "Matchday 32",
      "Matchday 33",
      "Matchday 34"
    ]
  },
  {
    id: "france",
    country: "France",
    countryCode: "france",
    flag: "\u{1F1EB}\u{1F1F7}",
    leagueName: "Ligue 1",
    leagueCode: "L1",
    category: "europe_top7",
    espnCode: "fra.1",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Matchday 25",
      "Matchday 26",
      "Matchday 27",
      "Matchday 28",
      "Matchday 29",
      "Matchday 30",
      "Matchday 31",
      "Matchday 32",
      "Matchday 33",
      "Matchday 34"
    ]
  },
  {
    id: "europe_ucl",
    country: "Europe",
    countryCode: "europe_ucl",
    flag: "\u{1F1EA}\u{1F1FA}",
    leagueName: "UEFA Champions League",
    leagueCode: "UCL",
    category: "europe_top7",
    espnCode: "uefa.champions",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Round of 16 (1st Leg)",
      "Round of 16 (2nd Leg)",
      "Quarter-Finals (1st Leg)",
      "Quarter-Finals (2nd Leg)",
      "Semi-Finals (1st Leg)",
      "Semi-Finals (2nd Leg)",
      "Final (Munich 2025)"
    ]
  },
  {
    id: "europe_uel",
    country: "Europe",
    countryCode: "europe_uel",
    flag: "\u{1F1EA}\u{1F1FA}",
    leagueName: "UEFA Europa League",
    leagueCode: "UEL",
    category: "europe_top7",
    espnCode: "uefa.europa",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Round of 16 (1st Leg)",
      "Round of 16 (2nd Leg)",
      "Quarter-Finals (1st Leg)",
      "Quarter-Finals (2nd Leg)",
      "Semi-Finals (1st Leg)",
      "Semi-Finals (2nd Leg)",
      "Final (Bilbao 2025)"
    ]
  },
  {
    id: "europe_uecl",
    country: "Europe",
    countryCode: "europe_uecl",
    flag: "\u{1F1EA}\u{1F1FA}",
    leagueName: "UEFA Conference League",
    leagueCode: "UECL",
    category: "europe_top7",
    espnCode: "uefa.europa.conf",
    defaultMatchdays: ["Current / Next Matchday", "League Phase", "Knockout Play-Offs", "Round of 16", "Quarter-Finals", "Semi-Finals", "Final"]
  },
  {
    id: "europe_euro",
    country: "Europe",
    countryCode: "europe_euro",
    flag: "\u{1F1EA}\u{1F1FA}",
    leagueName: "UEFA European Championship",
    leagueCode: "EURO",
    category: "europe_top7",
    espnCode: "uefa.euro",
    defaultMatchdays: ["Current / Next Matchday", "Qualifiers", "Group Stage", "Round of 16", "Quarter-Finals", "Semi-Finals", "Final"]
  },
  {
    id: "england_wsl",
    country: "England",
    countryCode: "england_wsl",
    flag: "\u{1F3F4}",
    leagueName: "English Women\u2019s Super League",
    leagueCode: "WSL",
    category: "europe_top7",
    espnCode: "eng.w.1",
    defaultMatchdays: ["Current / Next Matchday", "Matchday 1", "Matchday 2", "Matchday 3", "Matchday 4", "Matchday 5"]
  },
  // 2. UGANDA LEAGUE & AFRICA CHAMPIONS LEAGUE
  {
    id: "uganda",
    country: "Uganda",
    countryCode: "uganda",
    flag: "\u{1F1FA}\u{1F1EC}",
    leagueName: "Uganda Super League (Uganda Premier League)",
    leagueCode: "UPL",
    category: "uganda_africa",
    espnCode: "uga.1",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Matchday 21",
      "Matchday 22",
      "Matchday 23",
      "Matchday 24",
      "Matchday 25",
      "Matchday 26",
      "Matchday 27",
      "Matchday 28",
      "Matchday 29",
      "Matchday 30"
    ]
  },
  {
    id: "caf_cl",
    country: "Africa",
    countryCode: "caf_cl",
    flag: "\u{1F30D}",
    leagueName: "TotalEnergies CAF Champions League",
    leagueCode: "CAFCL",
    category: "uganda_africa",
    espnCode: "caf.champions",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Group Stage - Matchday 5",
      "Group Stage - Matchday 6",
      "Quarter-Finals (1st Leg)",
      "Quarter-Finals (2nd Leg)",
      "Semi-Finals (1st Leg)",
      "Semi-Finals (2nd Leg)",
      "Final"
    ]
  },
  {
    id: "caf_cc",
    country: "Africa",
    countryCode: "caf_cc",
    flag: "\u{1F30D}",
    leagueName: "CAF Confederation Cup",
    leagueCode: "CAFCC",
    category: "uganda_africa",
    espnCode: "caf.confed",
    defaultMatchdays: ["Current / Next Matchday", "Qualifiers", "Group Stage", "Quarter-Finals", "Semi-Finals", "Final"]
  },
  // 3. ALL MAJOR FIFA TOURNAMENTS
  {
    id: "fifa_world_cup",
    country: "FIFA",
    countryCode: "fifa_world_cup",
    flag: "\u{1F3C6}",
    leagueName: "FIFA World Cup",
    leagueCode: "FWC",
    category: "fifa_tournaments",
    espnCode: "fifa.world",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Group Stage - Matchday 1",
      "Group Stage - Matchday 2",
      "Group Stage - Matchday 3",
      "Round of 32",
      "Round of 16",
      "Quarter-Finals",
      "Semi-Finals",
      "3rd Place Playoff",
      "World Cup Final"
    ]
  },
  {
    id: "fifa_cwc",
    country: "FIFA",
    countryCode: "fifa_cwc",
    flag: "\u{1F310}",
    leagueName: "FIFA Club World Cup",
    leagueCode: "CWC",
    category: "fifa_tournaments",
    espnCode: "fifa.cwc",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Group Stage - Matchday 1",
      "Group Stage - Matchday 2",
      "Group Stage - Matchday 3",
      "Round of 16",
      "Quarter-Finals",
      "Semi-Finals",
      "Club World Cup Final"
    ]
  },
  {
    id: "fifa_wwc",
    country: "FIFA",
    countryCode: "fifa_wwc",
    flag: "\u2B50",
    leagueName: "FIFA Women\u2019s World Cup",
    leagueCode: "WWC",
    category: "fifa_tournaments",
    espnCode: "fifa.wwc",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Group Stage - Matchday 1",
      "Group Stage - Matchday 2",
      "Group Stage - Matchday 3",
      "Round of 16",
      "Quarter-Finals",
      "Semi-Finals",
      "Final"
    ]
  },
  {
    id: "fifa_olympics",
    country: "FIFA",
    countryCode: "fifa_olympics",
    flag: "\u{1F3C5}",
    leagueName: "Olympic Football Tournament",
    leagueCode: "OLY",
    category: "fifa_tournaments",
    espnCode: "fifa.olympics",
    defaultMatchdays: ["Current / Next Matchday", "Group Stage", "Quarter-Finals", "Semi-Finals", "Bronze Medal Match", "Gold Medal Match"]
  },
  {
    id: "caf_afcon",
    country: "Africa",
    countryCode: "caf_afcon",
    flag: "\u{1F30D}",
    leagueName: "CAF Africa Cup of Nations (AFCON)",
    leagueCode: "AFCON",
    category: "fifa_tournaments",
    espnCode: "caf.nations",
    defaultMatchdays: [
      "Current / Next Matchday",
      "Group Stage - Matchday 1",
      "Group Stage - Matchday 2",
      "Group Stage - Matchday 3",
      "Round of 16",
      "Quarter-Finals",
      "Semi-Finals",
      "3rd Place Final",
      "AFCON Final"
    ]
  }
];
var TOP_5_LEAGUES = ALL_LEAGUES_AND_TOURNAMENTS;
var fixturesCache = /* @__PURE__ */ new Map();
var CACHE_TTL_MS = 60 * 1e3;
var FALLBACK_FIXTURES = {
  // ----------------------------------------------------
  // 1. ENGLAND - PREMIER LEAGUE
  // ----------------------------------------------------
  england: [
    {
      id: "eng_mun_che",
      leagueId: "eng.1",
      leagueName: "English Premier League",
      country: "England",
      countryFlag: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
      competition: "PREMIER LEAGUE",
      matchday: "Matchday 29",
      homeTeam: {
        name: "MANCHESTER UNITED",
        shortName: "MAN UNITED",
        code: "MUN",
        color: "#DC0505",
        score: 2
      },
      awayTeam: {
        name: "CHELSEA FC",
        shortName: "CHELSEA",
        code: "CHE",
        color: "#0055FF",
        score: 1
      },
      status: "LIVE",
      statusText: "64' (2nd Half)",
      clock: "64:27",
      clockSeconds: 64 * 60 + 27,
      addedTime: "+4'",
      venue: "Old Trafford, Manchester",
      kickoffTime: "17:30 GMT",
      updatedAt: Date.now()
    },
    {
      id: "eng_ars_mci",
      leagueId: "eng.1",
      leagueName: "English Premier League",
      country: "England",
      countryFlag: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
      competition: "PREMIER LEAGUE",
      matchday: "Matchday 29",
      homeTeam: {
        name: "ARSENAL FC",
        shortName: "ARSENAL",
        code: "ARS",
        color: "#EF0107",
        score: 1
      },
      awayTeam: {
        name: "MANCHESTER CITY",
        shortName: "MAN CITY",
        code: "MCI",
        color: "#6CABDD",
        score: 1
      },
      status: "LIVE",
      statusText: "78' (2nd Half)",
      clock: "78:12",
      clockSeconds: 78 * 60 + 12,
      addedTime: "+5'",
      venue: "Emirates Stadium, London",
      kickoffTime: "16:30 GMT",
      updatedAt: Date.now()
    },
    {
      id: "eng_liv_tot",
      leagueId: "eng.1",
      leagueName: "English Premier League",
      country: "England",
      countryFlag: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
      competition: "PREMIER LEAGUE",
      matchday: "Matchday 29",
      homeTeam: {
        name: "LIVERPOOL FC",
        shortName: "LIVERPOOL",
        code: "LIV",
        color: "#C8102E",
        score: 0
      },
      awayTeam: {
        name: "TOTTENHAM HOTSPUR",
        shortName: "TOTTENHAM",
        code: "TOT",
        color: "#132257",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 16:30",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Anfield, Liverpool",
      kickoffTime: "Sun 16:30 GMT",
      updatedAt: Date.now()
    },
    {
      id: "eng_new_avl",
      leagueId: "eng.1",
      leagueName: "English Premier League",
      country: "England",
      countryFlag: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
      competition: "PREMIER LEAGUE",
      matchday: "Matchday 30",
      homeTeam: {
        name: "NEWCASTLE UNITED",
        shortName: "NEWCASTLE",
        code: "NEW",
        color: "#241F20",
        score: 0
      },
      awayTeam: {
        name: "ASTON VILLA",
        shortName: "ASTON VILLA",
        code: "AVL",
        color: "#95BFE5",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sat 15:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "St. James' Park, Newcastle",
      kickoffTime: "Sat 15:00 GMT",
      updatedAt: Date.now()
    },
    {
      id: "eng_che_ars",
      leagueId: "eng.1",
      leagueName: "English Premier League",
      country: "England",
      countryFlag: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
      competition: "PREMIER LEAGUE",
      matchday: "Matchday 30",
      homeTeam: {
        name: "CHELSEA FC",
        shortName: "CHELSEA",
        code: "CHE",
        color: "#0055FF",
        score: 0
      },
      awayTeam: {
        name: "ARSENAL FC",
        shortName: "ARSENAL",
        code: "ARS",
        color: "#EF0107",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 16:30",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Stamford Bridge, London",
      kickoffTime: "Sun 16:30 GMT",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 2. SPAIN - LA LIGA
  // ----------------------------------------------------
  spain: [
    {
      id: "esp_rma_bar",
      leagueId: "esp.1",
      leagueName: "Spanish LALIGA",
      country: "Spain",
      countryFlag: "\u{1F1EA}\u{1F1F8}",
      competition: "LA LIGA",
      matchday: "Matchday 29",
      homeTeam: {
        name: "REAL MADRID",
        shortName: "REAL MADRID",
        code: "RMA",
        color: "#FEBE10",
        score: 2
      },
      awayTeam: {
        name: "FC BARCELONA",
        shortName: "BARCELONA",
        code: "BAR",
        color: "#004D98",
        score: 2
      },
      status: "LIVE",
      statusText: "82' (2nd Half)",
      clock: "82:45",
      clockSeconds: 82 * 60 + 45,
      addedTime: "+3'",
      venue: "Santiago Bernab\xE9u, Madrid",
      kickoffTime: "20:00 CET",
      updatedAt: Date.now()
    },
    {
      id: "esp_atm_sev",
      leagueId: "esp.1",
      leagueName: "Spanish LALIGA",
      country: "Spain",
      countryFlag: "\u{1F1EA}\u{1F1F8}",
      competition: "LA LIGA",
      matchday: "Matchday 29",
      homeTeam: {
        name: "ATL\xC9TICO MADRID",
        shortName: "ATLETICO",
        code: "ATM",
        color: "#CB3524",
        score: 0
      },
      awayTeam: {
        name: "SEVILLA FC",
        shortName: "SEVILLA",
        code: "SEV",
        color: "#F43333",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 21:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "C\xEDvitas Metropolitano, Madrid",
      kickoffTime: "Sun 21:00 CET",
      updatedAt: Date.now()
    },
    {
      id: "esp_rso_ath",
      leagueId: "esp.1",
      leagueName: "Spanish LALIGA",
      country: "Spain",
      countryFlag: "\u{1F1EA}\u{1F1F8}",
      competition: "LA LIGA",
      matchday: "Matchday 30",
      homeTeam: {
        name: "REAL SOCIEDAD",
        shortName: "SOCIEDAD",
        code: "RSO",
        color: "#0067B1",
        score: 0
      },
      awayTeam: {
        name: "ATHLETIC CLUB",
        shortName: "ATHLETIC",
        code: "ATH",
        color: "#EE2524",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sat 18:30",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Reale Arena, San Sebasti\xE1n",
      kickoffTime: "Sat 18:30 CET",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 3. ITALY - SERIE A
  // ----------------------------------------------------
  italy: [
    {
      id: "ita_mil_int",
      leagueId: "ita.1",
      leagueName: "Italian Serie A",
      country: "Italy",
      countryFlag: "\u{1F1EE}\u{1F1F9}",
      competition: "SERIE A",
      matchday: "Matchday 29",
      homeTeam: {
        name: "AC MILAN",
        shortName: "MILAN",
        code: "ACM",
        color: "#FB090B",
        score: 1
      },
      awayTeam: {
        name: "INTER MILAN",
        shortName: "INTER",
        code: "INT",
        color: "#002F6C",
        score: 1
      },
      status: "LIVE",
      statusText: "56' (2nd Half)",
      clock: "56:19",
      clockSeconds: 56 * 60 + 19,
      addedTime: "+2'",
      venue: "San Siro, Milan",
      kickoffTime: "19:45 CET",
      updatedAt: Date.now()
    },
    {
      id: "ita_juv_nap",
      leagueId: "ita.1",
      leagueName: "Italian Serie A",
      country: "Italy",
      countryFlag: "\u{1F1EE}\u{1F1F9}",
      competition: "SERIE A",
      matchday: "Matchday 29",
      homeTeam: {
        name: "JUVENTUS FC",
        shortName: "JUVENTUS",
        code: "JUV",
        color: "#000000",
        score: 0
      },
      awayTeam: {
        name: "SSC NAPOLI",
        shortName: "NAPOLI",
        code: "NAP",
        color: "#0080FF",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 20:45",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Allianz Stadium, Turin",
      kickoffTime: "Sun 20:45 CET",
      updatedAt: Date.now()
    },
    {
      id: "ita_rom_laz",
      leagueId: "ita.1",
      leagueName: "Italian Serie A",
      country: "Italy",
      countryFlag: "\u{1F1EE}\u{1F1F9}",
      competition: "SERIE A",
      matchday: "Matchday 30",
      homeTeam: {
        name: "AS ROMA",
        shortName: "ROMA",
        code: "ASR",
        color: "#8E1F2F",
        score: 0
      },
      awayTeam: {
        name: "SS LAZIO",
        shortName: "LAZIO",
        code: "LAZ",
        color: "#87D8F7",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sat 18:00 (Derby della Capitale)",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Stadio Olimpico, Rome",
      kickoffTime: "Sat 18:00 CET",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 4. GERMANY - BUNDESLIGA
  // ----------------------------------------------------
  germany: [
    {
      id: "ger_bay_dor",
      leagueId: "ger.1",
      leagueName: "German Bundesliga",
      country: "Germany",
      countryFlag: "\u{1F1E9}\u{1F1EA}",
      competition: "BUNDESLIGA",
      matchday: "Matchday 26",
      homeTeam: {
        name: "BAYERN MUNICH",
        shortName: "BAYERN",
        code: "FCB",
        color: "#DC052D",
        score: 3
      },
      awayTeam: {
        name: "BORUSSIA DORTMUND",
        shortName: "DORTMUND",
        code: "BVB",
        color: "#FDE100",
        score: 2
      },
      status: "LIVE",
      statusText: "71' (Der Klassiker)",
      clock: "71:40",
      clockSeconds: 71 * 60 + 40,
      addedTime: "+4'",
      venue: "Allianz Arena, Munich",
      kickoffTime: "18:30 CET",
      updatedAt: Date.now()
    },
    {
      id: "ger_lev_rbl",
      leagueId: "ger.1",
      leagueName: "German Bundesliga",
      country: "Germany",
      countryFlag: "\u{1F1E9}\u{1F1EA}",
      competition: "BUNDESLIGA",
      matchday: "Matchday 26",
      homeTeam: {
        name: "BAYER LEVERKUSEN",
        shortName: "LEVERKUSEN",
        code: "B04",
        color: "#E32221",
        score: 0
      },
      awayTeam: {
        name: "RB LEIPZIG",
        shortName: "LEIPZIG",
        code: "RBL",
        color: "#0C2340",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 17:30",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "BayArena, Leverkusen",
      kickoffTime: "Sun 17:30 CET",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 5. FRANCE - LIGUE 1
  // ----------------------------------------------------
  france: [
    {
      id: "fra_psg_mar",
      leagueId: "fra.1",
      leagueName: "French Ligue 1",
      country: "France",
      countryFlag: "\u{1F1EB}\u{1F1F7}",
      competition: "LIGUE 1",
      matchday: "Matchday 26",
      homeTeam: {
        name: "PARIS SAINT-GERMAIN",
        shortName: "PSG",
        code: "PSG",
        color: "#004170",
        score: 2
      },
      awayTeam: {
        name: "OLYMPIQUE MARSEILLE",
        shortName: "MARSEILLE",
        code: "OM",
        color: "#2FAEE0",
        score: 0
      },
      status: "LIVE",
      statusText: "61' (Le Classique)",
      clock: "61:14",
      clockSeconds: 61 * 60 + 14,
      addedTime: "+3'",
      venue: "Parc des Princes, Paris",
      kickoffTime: "20:45 CET",
      updatedAt: Date.now()
    },
    {
      id: "fra_mon_lyo",
      leagueId: "fra.1",
      leagueName: "French Ligue 1",
      country: "France",
      countryFlag: "\u{1F1EB}\u{1F1F7}",
      competition: "LIGUE 1",
      matchday: "Matchday 26",
      homeTeam: {
        name: "AS MONACO",
        shortName: "MONACO",
        code: "ASM",
        color: "#E31B23",
        score: 0
      },
      awayTeam: {
        name: "OLYMPIQUE LYONNAIS",
        shortName: "LYON",
        code: "OL",
        color: "#001D4A",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 17:05",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Stade Louis II, Monaco",
      kickoffTime: "Sun 17:05 CET",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 6. EUROPE - UEFA CHAMPIONS LEAGUE
  // ----------------------------------------------------
  europe_ucl: [
    {
      id: "ucl_rma_mci",
      leagueId: "uefa.champions",
      leagueName: "UEFA Champions League",
      country: "Europe",
      countryFlag: "\u{1F1EA}\u{1F1FA}",
      competition: "CHAMPIONS LEAGUE",
      matchday: "Quarter-Finals (1st Leg)",
      homeTeam: {
        name: "REAL MADRID",
        shortName: "REAL MADRID",
        code: "RMA",
        color: "#FEBE10",
        score: 3
      },
      awayTeam: {
        name: "MANCHESTER CITY",
        shortName: "MAN CITY",
        code: "MCI",
        color: "#6CABDD",
        score: 3
      },
      status: "LIVE",
      statusText: "88' (Quarter-Final)",
      clock: "88:02",
      clockSeconds: 88 * 60 + 2,
      addedTime: "+5'",
      venue: "Santiago Bernab\xE9u, Madrid",
      kickoffTime: "21:00 CET",
      updatedAt: Date.now()
    },
    {
      id: "ucl_bay_ars",
      leagueId: "uefa.champions",
      leagueName: "UEFA Champions League",
      country: "Europe",
      countryFlag: "\u{1F1EA}\u{1F1FA}",
      competition: "CHAMPIONS LEAGUE",
      matchday: "Quarter-Finals (1st Leg)",
      homeTeam: {
        name: "BAYERN MUNICH",
        shortName: "BAYERN",
        code: "FCB",
        color: "#DC052D",
        score: 0
      },
      awayTeam: {
        name: "ARSENAL FC",
        shortName: "ARSENAL",
        code: "ARS",
        color: "#EF0107",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Wed 21:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Allianz Arena, Munich",
      kickoffTime: "Wed 21:00 CET",
      updatedAt: Date.now()
    },
    {
      id: "ucl_psg_bar",
      leagueId: "uefa.champions",
      leagueName: "UEFA Champions League",
      country: "Europe",
      countryFlag: "\u{1F1EA}\u{1F1FA}",
      competition: "CHAMPIONS LEAGUE",
      matchday: "Quarter-Finals (2nd Leg)",
      homeTeam: {
        name: "FC BARCELONA",
        shortName: "BARCELONA",
        code: "BAR",
        color: "#A50044",
        score: 0
      },
      awayTeam: {
        name: "PARIS SAINT-GERMAIN",
        shortName: "PSG",
        code: "PSG",
        color: "#004170",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Next Week 21:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Estadi Ol\xEDmpic Llu\xEDs Companys, Barcelona",
      kickoffTime: "21:00 CET",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 7. EUROPE - UEFA EUROPA LEAGUE
  // ----------------------------------------------------
  europe_uel: [
    {
      id: "uel_mun_rom",
      leagueId: "uefa.europa",
      leagueName: "UEFA Europa League",
      country: "Europe",
      countryFlag: "\u{1F1EA}\u{1F1FA}",
      competition: "EUROPA LEAGUE",
      matchday: "Quarter-Finals (1st Leg)",
      homeTeam: {
        name: "MANCHESTER UNITED",
        shortName: "MAN UNITED",
        code: "MUN",
        color: "#DC0505",
        score: 2
      },
      awayTeam: {
        name: "AS ROMA",
        shortName: "ROMA",
        code: "ASR",
        color: "#8E1F2F",
        score: 1
      },
      status: "LIVE",
      statusText: "69' (2nd Half)",
      clock: "69:44",
      clockSeconds: 69 * 60 + 44,
      addedTime: "+3'",
      venue: "Old Trafford, Manchester",
      kickoffTime: "20:00 BST",
      updatedAt: Date.now()
    },
    {
      id: "uel_tot_ath",
      leagueId: "uefa.europa",
      leagueName: "UEFA Europa League",
      country: "Europe",
      countryFlag: "\u{1F1EA}\u{1F1FA}",
      competition: "EUROPA LEAGUE",
      matchday: "Quarter-Finals (1st Leg)",
      homeTeam: {
        name: "TOTTENHAM HOTSPUR",
        shortName: "TOTTENHAM",
        code: "TOT",
        color: "#132257",
        score: 0
      },
      awayTeam: {
        name: "ATHLETIC CLUB",
        shortName: "ATHLETIC",
        code: "ATH",
        color: "#EE2524",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Thu 20:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Tottenham Hotspur Stadium, London",
      kickoffTime: "Thu 20:00 BST",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 8. UGANDA PREMIER LEAGUE (StarTimes UPL)
  // ----------------------------------------------------
  uganda: [
    {
      id: "uga_vil_vip",
      leagueId: "uga.1",
      leagueName: "Uganda Premier League",
      country: "Uganda",
      countryFlag: "\u{1F1FA}\u{1F1EC}",
      competition: "UGANDA PREMIER LEAGUE",
      matchday: "Matchday 22",
      homeTeam: {
        name: "SC VILLA",
        shortName: "SC VILLA",
        code: "VIL",
        color: "#003399",
        score: 2
      },
      awayTeam: {
        name: "VIPERS SC",
        shortName: "VIPERS SC",
        code: "VIP",
        color: "#DC143C",
        score: 1
      },
      status: "LIVE",
      statusText: "73' (Ugandan Derby)",
      clock: "73:15",
      clockSeconds: 73 * 60 + 15,
      addedTime: "+4'",
      venue: "Mandela National Stadium, Namboole",
      kickoffTime: "16:00 EAT",
      updatedAt: Date.now()
    },
    {
      id: "uga_kcc_exp",
      leagueId: "uga.1",
      leagueName: "Uganda Premier League",
      country: "Uganda",
      countryFlag: "\u{1F1FA}\u{1F1EC}",
      competition: "UGANDA PREMIER LEAGUE",
      matchday: "Matchday 22",
      homeTeam: {
        name: "KCCA FC",
        shortName: "KCCA FC",
        code: "KCC",
        color: "#F5B800",
        score: 0
      },
      awayTeam: {
        name: "EXPRESS FC",
        shortName: "EXPRESS FC",
        code: "EXP",
        color: "#D60000",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Today 19:00 (Kampala Derby)",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "MTN Omondi Stadium, Lugogo",
      kickoffTime: "19:00 EAT",
      updatedAt: Date.now()
    },
    {
      id: "uga_ura_bul",
      leagueId: "uga.1",
      leagueName: "Uganda Premier League",
      country: "Uganda",
      countryFlag: "\u{1F1FA}\u{1F1EC}",
      competition: "UGANDA PREMIER LEAGUE",
      matchday: "Matchday 23",
      homeTeam: {
        name: "URA FC",
        shortName: "URA FC",
        code: "URA",
        color: "#1E40AF",
        score: 0
      },
      awayTeam: {
        name: "BUL FC",
        shortName: "BUL FC",
        code: "BUL",
        color: "#15803D",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sat 16:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "FUFA Technical Centre, Njeru",
      kickoffTime: "Sat 16:00 EAT",
      updatedAt: Date.now()
    },
    {
      id: "uga_kit_nec",
      leagueId: "uga.1",
      leagueName: "Uganda Premier League",
      country: "Uganda",
      countryFlag: "\u{1F1FA}\u{1F1EC}",
      competition: "UGANDA PREMIER LEAGUE",
      matchday: "Matchday 23",
      homeTeam: {
        name: "KITARA FC",
        shortName: "KITARA FC",
        code: "KIT",
        color: "#991B1B",
        score: 0
      },
      awayTeam: {
        name: "NEC FC",
        shortName: "NEC FC",
        code: "NEC",
        color: "#1E3A8A",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 16:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Masindi Stadium, Masindi",
      kickoffTime: "Sun 16:00 EAT",
      updatedAt: Date.now()
    },
    {
      id: "uga_mar_wak",
      leagueId: "uga.1",
      leagueName: "Uganda Premier League",
      country: "Uganda",
      countryFlag: "\u{1F1FA}\u{1F1EC}",
      competition: "UGANDA PREMIER LEAGUE",
      matchday: "Matchday 24",
      homeTeam: {
        name: "MAROONS FC",
        shortName: "MAROONS",
        code: "MAR",
        color: "#800000",
        score: 0
      },
      awayTeam: {
        name: "WAKISO GIANTS",
        shortName: "WAKISO GIANTS",
        code: "WAK",
        color: "#7E22CE",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Next Fri 16:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Luzira Prisons Grounds, Kampala",
      kickoffTime: "Fri 16:00 EAT",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 9. AFRICA - CAF CHAMPIONS LEAGUE
  // ----------------------------------------------------
  caf_cl: [
    {
      id: "caf_ahl_est",
      leagueId: "caf.champions",
      leagueName: "TotalEnergies CAF Champions League",
      country: "Africa",
      countryFlag: "\u{1F30D}",
      competition: "CAF CHAMPIONS LEAGUE",
      matchday: "Quarter-Finals (1st Leg)",
      homeTeam: {
        name: "AL AHLY SC",
        shortName: "AL AHLY",
        code: "AHL",
        color: "#DC2626",
        score: 2
      },
      awayTeam: {
        name: "ESP\xC9RANCE DE TUNIS",
        shortName: "ESP\xC9RANCE",
        code: "EST",
        color: "#EAB308",
        score: 0
      },
      status: "LIVE",
      statusText: "68' (Clash of Titans)",
      clock: "68:10",
      clockSeconds: 68 * 60 + 10,
      addedTime: "+4'",
      venue: "Cairo International Stadium, Egypt",
      kickoffTime: "20:00 CAT",
      updatedAt: Date.now()
    },
    {
      id: "caf_sun_tpm",
      leagueId: "caf.champions",
      leagueName: "TotalEnergies CAF Champions League",
      country: "Africa",
      countryFlag: "\u{1F30D}",
      competition: "CAF CHAMPIONS LEAGUE",
      matchday: "Quarter-Finals (1st Leg)",
      homeTeam: {
        name: "MAMELODI SUNDOWNS",
        shortName: "SUNDOWNS",
        code: "SUN",
        color: "#FACC15",
        score: 0
      },
      awayTeam: {
        name: "TP MAZEMBE",
        shortName: "TP MAZEMBE",
        code: "TPM",
        color: "#000000",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sat 15:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Loftus Versfeld Stadium, Pretoria",
      kickoffTime: "Sat 15:00 SAST",
      updatedAt: Date.now()
    },
    {
      id: "caf_raj_yan",
      leagueId: "caf.champions",
      leagueName: "TotalEnergies CAF Champions League",
      country: "Africa",
      countryFlag: "\u{1F30D}",
      competition: "CAF CHAMPIONS LEAGUE",
      matchday: "Quarter-Finals (2nd Leg)",
      homeTeam: {
        name: "RAJA CASABLANCA",
        shortName: "RAJA CA",
        code: "RAJ",
        color: "#059669",
        score: 0
      },
      awayTeam: {
        name: "YOUNG AFRICANS SC",
        shortName: "YANGA SC",
        code: "YAN",
        color: "#16A34A",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 19:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Stade Mohammed V, Casablanca",
      kickoffTime: "Sun 19:00 GMT+1",
      updatedAt: Date.now()
    }
  ],
  // ----------------------------------------------------
  // 10. MAJOR FIFA TOURNAMENTS
  // ----------------------------------------------------
  fifa_world_cup: [
    {
      id: "fwc_bra_fra",
      leagueId: "fifa.world",
      leagueName: "FIFA World Cup",
      country: "FIFA",
      countryFlag: "\u{1F3C6}",
      competition: "FIFA WORLD CUP",
      matchday: "Quarter-Finals",
      homeTeam: {
        name: "BRAZIL",
        shortName: "BRAZIL",
        code: "BRA",
        color: "#FFDF00",
        score: 2
      },
      awayTeam: {
        name: "FRANCE",
        shortName: "FRANCE",
        code: "FRA",
        color: "#002654",
        score: 1
      },
      status: "LIVE",
      statusText: "84' (World Cup QF)",
      clock: "84:22",
      clockSeconds: 84 * 60 + 22,
      addedTime: "+6'",
      venue: "MetLife Stadium, New Jersey",
      kickoffTime: "20:00 EST",
      updatedAt: Date.now()
    },
    {
      id: "fwc_arg_eng",
      leagueId: "fifa.world",
      leagueName: "FIFA World Cup",
      country: "FIFA",
      countryFlag: "\u{1F3C6}",
      competition: "FIFA WORLD CUP",
      matchday: "Quarter-Finals",
      homeTeam: {
        name: "ARGENTINA",
        shortName: "ARGENTINA",
        code: "ARG",
        color: "#75AADB",
        score: 0
      },
      awayTeam: {
        name: "ENGLAND",
        shortName: "ENGLAND",
        code: "ENG",
        color: "#FFFFFF",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Tomorrow 18:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "AT&T Stadium, Dallas",
      kickoffTime: "18:00 CST",
      updatedAt: Date.now()
    },
    {
      id: "fwc_esp_ger",
      leagueId: "fifa.world",
      leagueName: "FIFA World Cup",
      country: "FIFA",
      countryFlag: "\u{1F3C6}",
      competition: "FIFA WORLD CUP",
      matchday: "Semi-Finals",
      homeTeam: {
        name: "SPAIN",
        shortName: "SPAIN",
        code: "ESP",
        color: "#C60B1E",
        score: 0
      },
      awayTeam: {
        name: "GERMANY",
        shortName: "GERMANY",
        code: "GER",
        color: "#000000",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Semi-Final",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Mercedes-Benz Stadium, Atlanta",
      kickoffTime: "20:00 EST",
      updatedAt: Date.now()
    }
  ],
  fifa_cwc: [
    {
      id: "cwc_rma_ahl",
      leagueId: "fifa.cwc",
      leagueName: "FIFA Club World Cup",
      country: "FIFA",
      countryFlag: "\u{1F310}",
      competition: "FIFA CLUB WORLD CUP",
      matchday: "Round of 16",
      homeTeam: {
        name: "REAL MADRID",
        shortName: "REAL MADRID",
        code: "RMA",
        color: "#FEBE10",
        score: 3
      },
      awayTeam: {
        name: "AL AHLY SC",
        shortName: "AL AHLY",
        code: "AHL",
        color: "#DC2626",
        score: 1
      },
      status: "LIVE",
      statusText: "77' (Club World Cup)",
      clock: "77:05",
      clockSeconds: 77 * 60 + 5,
      addedTime: "+4'",
      venue: "Hard Rock Stadium, Miami",
      kickoffTime: "21:00 EST",
      updatedAt: Date.now()
    },
    {
      id: "cwc_mci_fla",
      leagueId: "fifa.cwc",
      leagueName: "FIFA Club World Cup",
      country: "FIFA",
      countryFlag: "\u{1F310}",
      competition: "FIFA CLUB WORLD CUP",
      matchday: "Round of 16",
      homeTeam: {
        name: "MANCHESTER CITY",
        shortName: "MAN CITY",
        code: "MCI",
        color: "#6CABDD",
        score: 0
      },
      awayTeam: {
        name: "FLAMENGO",
        shortName: "FLAMENGO",
        code: "FLA",
        color: "#C4122D",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Tomorrow 19:30",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Rose Bowl, Pasadena",
      kickoffTime: "19:30 PST",
      updatedAt: Date.now()
    }
  ],
  fifa_wwc: [
    {
      id: "wwc_usa_esp",
      leagueId: "fifa.wwc",
      leagueName: "FIFA Women\u2019s World Cup",
      country: "FIFA",
      countryFlag: "\u2B50",
      competition: "WOMEN\u2019S WORLD CUP",
      matchday: "Quarter-Finals",
      homeTeam: {
        name: "USA WOMEN",
        shortName: "USA",
        code: "USA",
        color: "#0A3161",
        score: 2
      },
      awayTeam: {
        name: "SPAIN WOMEN",
        shortName: "SPAIN",
        code: "ESP",
        color: "#C60B1E",
        score: 1
      },
      status: "LIVE",
      statusText: "65' (Women's World Cup)",
      clock: "65:30",
      clockSeconds: 65 * 60 + 30,
      addedTime: "+3'",
      venue: "Stadium Australia, Sydney",
      kickoffTime: "19:00 AEST",
      updatedAt: Date.now()
    }
  ],
  caf_afcon: [
    {
      id: "afcon_uga_nga",
      leagueId: "caf.nations",
      leagueName: "CAF Africa Cup of Nations",
      country: "Africa",
      countryFlag: "\u{1F30D}",
      competition: "AFRICA CUP OF NATIONS",
      matchday: "Round of 16",
      homeTeam: {
        name: "UGANDA CRANES",
        shortName: "UGANDA",
        code: "UGA",
        color: "#FACC15",
        score: 1
      },
      awayTeam: {
        name: "NIGERIA SUPER EAGLES",
        shortName: "NIGERIA",
        code: "NGA",
        color: "#16A34A",
        score: 1
      },
      status: "LIVE",
      statusText: "80' (AFCON Knockout)",
      clock: "80:15",
      clockSeconds: 80 * 60 + 15,
      addedTime: "+5'",
      venue: "Stade de Marrakech, Morocco",
      kickoffTime: "20:00 GMT",
      updatedAt: Date.now()
    },
    {
      id: "afcon_sen_civ",
      leagueId: "caf.nations",
      leagueName: "CAF Africa Cup of Nations",
      country: "Africa",
      countryFlag: "\u{1F30D}",
      competition: "AFRICA CUP OF NATIONS",
      matchday: "Quarter-Finals",
      homeTeam: {
        name: "SENEGAL LIONS",
        shortName: "SENEGAL",
        code: "SEN",
        color: "#15803D",
        score: 0
      },
      awayTeam: {
        name: "IVORY COAST ELEPHANTS",
        shortName: "IVORY COAST",
        code: "CIV",
        color: "#EA580C",
        score: 0
      },
      status: "UPCOMING",
      statusText: "Upcoming Sun 21:00",
      clock: "00:00",
      clockSeconds: 0,
      addedTime: "",
      venue: "Stade Mohammed V, Casablanca",
      kickoffTime: "Sun 21:00 GMT",
      updatedAt: Date.now()
    }
  ]
};
function normalizeEspnEvent(event, leagueInfo, includeCompleted = false) {
  try {
    const comp = event.competitions?.[0];
    if (!comp) return null;
    const competitors = comp.competitors;
    if (!competitors || competitors.length < 2) return null;
    const homeComp = competitors.find((c) => c.homeAway === "home") || competitors[0];
    const awayComp = competitors.find((c) => c.homeAway === "away") || competitors[1];
    if (!homeComp || !awayComp) return null;
    const statusType = event.status?.type?.name || "";
    const statusState = String(event.status?.type?.state || "").toLowerCase();
    const isCompleted = Boolean(event.status?.type?.completed);
    const isFinal = isCompleted || statusType === "STATUS_FINAL" || statusType === "STATUS_FULL_TIME";
    if (isFinal && !includeCompleted) return null;
    const statusDescription = String(event.status?.type?.description || event.status?.detail || "");
    const isLive = !isFinal && (statusState === "in" || /STATUS_(IN_PROGRESS|HALFTIME|FIRST_HALF|SECOND_HALF|EXTRA_TIME|PENALTY_SHOOTOUT)/i.test(statusType) || /\b(live|in progress|first half|second half|extra time|penalt(y|ies))\b/i.test(statusDescription));
    const status = isFinal ? "FT" : isLive ? "LIVE" : "UPCOMING";
    const clockDisplay = event.status?.displayClock || "00:00";
    let clockSeconds = 0;
    if (clockDisplay.includes(":")) {
      const parts = clockDisplay.split(":").map((p) => parseInt(p, 10));
      if (!isNaN(parts[0]) && !isNaN(parts[1])) {
        clockSeconds = parts[0] * 60 + parts[1];
      }
    } else {
      const min = parseInt(clockDisplay, 10);
      if (!isNaN(min)) clockSeconds = min * 60;
    }
    const homeColor = homeComp.team?.color ? homeComp.team.color.startsWith("#") ? homeComp.team.color : `#${homeComp.team.color}` : "#DC0505";
    const awayColor = awayComp.team?.color ? awayComp.team.color.startsWith("#") ? awayComp.team.color : `#${awayComp.team.color}` : "#0055FF";
    const homeName = (homeComp.team?.name || homeComp.team?.displayName || "HOME").toUpperCase();
    const awayName = (awayComp.team?.name || awayComp.team?.displayName || "AWAY").toUpperCase();
    const homeShort = (homeComp.team?.shortDisplayName || homeName).toUpperCase();
    const awayShort = (awayComp.team?.shortDisplayName || awayName).toUpperCase();
    const homeCode = (homeComp.team?.abbreviation || homeShort.slice(0, 3)).toUpperCase();
    const awayCode = (awayComp.team?.abbreviation || awayShort.slice(0, 3)).toUpperCase();
    const homeScore = parseInt(homeComp.score || "0", 10) || 0;
    const awayScore = parseInt(awayComp.score || "0", 10) || 0;
    let statusText = event.status?.type?.description || "Upcoming";
    if (isLive) {
      statusText = `${clockDisplay} (Live)`;
    } else if (isFinal) {
      statusText = "Full Time";
    }
    const matchdayWeek = event.week?.number ? `Matchday ${event.week.number}` : void 0;
    return {
      id: event.id || `espn_${Date.now()}_${Math.random()}`,
      leagueId: leagueInfo.espnCode || leagueInfo.leagueCode,
      leagueName: leagueInfo.leagueName,
      country: leagueInfo.country,
      countryFlag: leagueInfo.flag,
      competition: leagueInfo.leagueName.toUpperCase(),
      matchday: matchdayWeek,
      homeTeam: {
        name: homeName,
        shortName: homeShort,
        code: homeCode,
        color: homeColor,
        score: homeScore,
        logo: homeComp.team?.logo
      },
      awayTeam: {
        name: awayName,
        shortName: awayShort,
        code: awayCode,
        color: awayColor,
        score: awayScore,
        logo: awayComp.team?.logo
      },
      status,
      statusText,
      clock: clockDisplay,
      clockSeconds,
      addedTime: isLive && clockSeconds >= 45 * 60 ? "+4'" : "",
      venue: comp.venue?.fullName || "Stadium",
      kickoffTime: event.date ? new Date(event.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : void 0,
      kickoffAt: event.date || void 0,
      updatedAt: Date.now()
    };
  } catch (err) {
    console.warn("[FixturesService] Failed to normalize ESPN event", err);
    return null;
  }
}
async function fetchOnlineFixtures(leagueQuery, matchdayQuery, includeCompleted = false, dateOverride) {
  const normQuery = (leagueQuery || "england").toLowerCase().trim();
  const leagueInfo = ALL_LEAGUES_AND_TOURNAMENTS.find(
    (l) => l.id.toLowerCase() === normQuery || l.countryCode.toLowerCase() === normQuery || l.country.toLowerCase() === normQuery || l.leagueCode.toLowerCase() === normQuery || l.leagueName.toLowerCase().includes(normQuery)
  ) || ALL_LEAGUES_AND_TOURNAMENTS[0];
  const cacheKey = `${leagueInfo.countryCode}_${dateOverride || matchdayQuery || "all"}_${includeCompleted ? "results" : "active"}`;
  const cached = fixturesCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS && (cached.data.length > 0 || Boolean(dateOverride))) {
    return {
      leagueId: leagueInfo.id,
      country: leagueInfo.country,
      leagueName: leagueInfo.leagueName,
      flag: leagueInfo.flag,
      availableMatchdays: leagueInfo.defaultMatchdays,
      selectedMatchday: matchdayQuery,
      fixtures: filterByMatchday(cached.data, matchdayQuery),
      source: "cached"
    };
  }
  if (leagueInfo.espnCode) {
    try {
      const dateQuery = dateOverride ? `?dates=${encodeURIComponent(dateOverride)}` : "";
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueInfo.espnCode}/scoreboard${dateQuery}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4e3);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) StudioGFX/1.0",
          Accept: "application/json"
        }
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.events)) {
          const normalized = [];
          for (const evt of data.events) {
            const item = normalizeEspnEvent(evt, leagueInfo, includeCompleted);
            if (item) normalized.push(item);
          }
          if (normalized.length > 0 || dateOverride) {
            fixturesCache.set(cacheKey, { timestamp: Date.now(), data: normalized });
            return {
              leagueId: leagueInfo.id,
              country: leagueInfo.country,
              leagueName: leagueInfo.leagueName,
              flag: leagueInfo.flag,
              availableMatchdays: leagueInfo.defaultMatchdays,
              selectedMatchday: matchdayQuery,
              fixtures: filterByMatchday(normalized, matchdayQuery),
              source: "online"
            };
          }
        }
      }
    } catch (err) {
      console.warn(`[FixturesService] Online fetch for ${leagueInfo.leagueName} failed, falling back to local dataset:`, err.message);
    }
  }
  const rawFallback = FALLBACK_FIXTURES[leagueInfo.id] || FALLBACK_FIXTURES[leagueInfo.countryCode] || FALLBACK_FIXTURES.england;
  const filtered = filterByMatchday(rawFallback, matchdayQuery);
  return {
    leagueId: leagueInfo.id,
    country: leagueInfo.country,
    leagueName: leagueInfo.leagueName,
    flag: leagueInfo.flag,
    availableMatchdays: leagueInfo.defaultMatchdays,
    selectedMatchday: matchdayQuery,
    fixtures: filtered,
    source: "fallback"
  };
}
function filterByMatchday(fixtures, matchdayQuery) {
  if (!matchdayQuery || matchdayQuery.includes("Current") || matchdayQuery.includes("Next") || matchdayQuery === "All") {
    return fixtures;
  }
  const filtered = fixtures.filter((f) => {
    if (!f.matchday) return true;
    return f.matchday.toLowerCase().includes(matchdayQuery.toLowerCase()) || matchdayQuery.toLowerCase().includes(f.matchday.toLowerCase());
  });
  return filtered.length > 0 ? filtered : fixtures;
}

// server/liveScoreService.ts
var LIVE_SCORE_API = "https://prod-cdn-mev-api.lsmedia1.com/api/v2";
var LIVE_SCORE_HEADERS = {
  Accept: "application/json",
  Origin: "https://www.livescore.com",
  Referer: "https://www.livescore.com/en/football/live/",
  "User-Agent": "Mozilla/5.0 StudioGFX/1.0"
};
var GLOBAL_COMPETITION_IDS = /* @__PURE__ */ new Set([
  "europe_ucl",
  "europe_uel",
  "europe_uecl",
  "europe_euro",
  "uganda",
  "caf_cl",
  "caf_cc",
  "caf_afcon"
]);
var GLOBAL_COMPETITION_NAMES = {
  uganda: "Uganda Premier League",
  caf_cl: "CAF Champions League",
  caf_afcon: "CAF Africa Cup of Nations"
};
var GLOBAL_COMPETITIONS = ALL_LEAGUES_AND_TOURNAMENTS.filter((league) => GLOBAL_COMPETITION_IDS.has(league.id)).map((league) => ({
  id: league.id,
  leagueName: GLOBAL_COMPETITION_NAMES[league.id] || league.leagueName,
  country: league.country
}));
function matchesGlobalCompetition(fixture, competitionId) {
  const name = fixture.leagueName.toLowerCase();
  const country = (fixture.country || "").toLowerCase();
  switch (competitionId) {
    case "europe_ucl":
      return name.includes("champions league") && !name.includes("caf");
    case "europe_uel":
      return name.includes("europa league");
    case "europe_uecl":
      return name.includes("conference league");
    case "europe_euro":
      return name.includes("european championship") || name === "euro";
    case "uganda":
      return country.includes("uganda") || name.includes("uganda premier league") || name.includes("uganda super league");
    case "caf_cl":
      return name.includes("caf champions league");
    case "caf_cc":
      return name.includes("caf confederation cup") || name.includes("caf confed cup");
    case "caf_afcon":
      return name.includes("africa cup of nations") || name.includes("afcon");
    default:
      return false;
  }
}
function getFixtureStatus(statusId) {
  if (statusId === 2 || statusId === 3 || statusId === 10) return "LIVE";
  if (statusId === 6) return "FT";
  if (statusId === 1) return "UPCOMING";
  return void 0;
}
function parseScore(value) {
  if (value === void 0 || !/^\d+$/.test(String(value).trim())) return void 0;
  const score = Number(value);
  return Number.isSafeInteger(score) ? score : void 0;
}
function normalizeFixture(event, section) {
  const status = getFixtureStatus(event.Esid);
  const sectionInfo = section.Ts;
  const homeTeam = event.T1?.[0];
  const awayTeam = event.T2?.[0];
  const homeScore = parseScore(event.Tr1);
  const awayScore = parseScore(event.Tr2);
  const kickoff = event.Est ? new Date(event.Est * 1e3) : void 0;
  if (!status || !event.Eid || !homeTeam?.Nm || !awayTeam?.Nm || !sectionInfo) return void 0;
  if (status !== "UPCOMING" && (homeScore === void 0 || awayScore === void 0)) return void 0;
  const clock = event.Eps || "";
  return {
    id: event.Eid,
    leagueId: String(sectionInfo.CompId || sectionInfo.Sid || section.Id || ""),
    leagueName: sectionInfo.Snm || "Football",
    country: sectionInfo.Cnm,
    status,
    statusText: status === "LIVE" ? clock || "In Play" : status === "FT" ? "Full Time" : "Upcoming",
    clock,
    kickoffAt: kickoff?.toISOString(),
    kickoffTime: kickoff?.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    homeTeam: {
      name: homeTeam.Nm,
      shortName: homeTeam.Abr || homeTeam.Nm,
      score: homeScore ?? 0
    },
    awayTeam: {
      name: awayTeam.Nm,
      shortName: awayTeam.Abr || awayTeam.Nm,
      score: awayScore ?? 0
    }
  };
}
async function fetchScoreboard(path4) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12e3);
  try {
    const response = await fetch(`${LIVE_SCORE_API}${path4}`, {
      headers: LIVE_SCORE_HEADERS,
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`LiveScore returned HTTP ${response.status}.`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}
async function fetchLiveScoreFeed(selectedCompetitionIds) {
  const today = /* @__PURE__ */ new Date();
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const getDateKey = (date) => date.toISOString().slice(0, 10).replace(/-/g, "");
  const [yesterdayResponse, todayResponse] = await Promise.all([
    fetchScoreboard(`/date/soccer/${getDateKey(yesterday)}/0?direction=down&locale=en`),
    fetchScoreboard(`/date/soccer/${getDateKey(today)}/0?direction=down&locale=en`)
  ]);
  const fixturesById = /* @__PURE__ */ new Map();
  for (const section of yesterdayResponse.Sctns || []) {
    for (const event of section.Ts?.Evs || []) {
      const fixture = normalizeFixture(event, section);
      if (fixture?.status === "FT") fixturesById.set(fixture.id, fixture);
    }
  }
  for (const section of todayResponse.Sctns || []) {
    for (const event of section.Ts?.Evs || []) {
      const fixture = normalizeFixture(event, section);
      if (fixture) fixturesById.set(fixture.id, fixture);
    }
  }
  const statusOrder = { LIVE: 0, FT: 1, UPCOMING: 2 };
  const allFixtures = [...fixturesById.values()].sort(
    (left, right) => statusOrder[left.status] - statusOrder[right.status] || (left.kickoffAt || "").localeCompare(right.kickoffAt || "")
  );
  const catalogOptions = GLOBAL_COMPETITIONS.map((competition) => ({
    leagueId: `catalog:${competition.id}`,
    leagueName: competition.leagueName,
    country: competition.country,
    source: "livescore",
    aliasLeagueIds: allFixtures.filter((fixture) => matchesGlobalCompetition(fixture, competition.id)).map((fixture) => fixture.leagueId)
  }));
  const catalogLeagueIds = new Set(catalogOptions.flatMap((option) => option.aliasLeagueIds || []));
  const liveCompetitionOptions = [...catalogOptions];
  const addedLeagueIds = /* @__PURE__ */ new Set();
  for (const fixture of allFixtures) {
    if (catalogLeagueIds.has(fixture.leagueId) || addedLeagueIds.has(fixture.leagueId)) continue;
    addedLeagueIds.add(fixture.leagueId);
    liveCompetitionOptions.push({
      leagueId: fixture.leagueId,
      leagueName: fixture.leagueName,
      country: fixture.country || "",
      source: "livescore"
    });
  }
  const selectedIds = selectedCompetitionIds === void 0 ? void 0 : new Set(selectedCompetitionIds);
  const fixtures = selectedIds === void 0 ? allFixtures : allFixtures.filter(
    (fixture) => selectedIds.has(fixture.leagueId) || GLOBAL_COMPETITIONS.some(
      (competition) => selectedIds.has(`catalog:${competition.id}`) && matchesGlobalCompetition(fixture, competition.id)
    )
  );
  return {
    success: true,
    source: "livescore",
    updatedAt: Date.now(),
    leagues: liveCompetitionOptions,
    fixtures
  };
}

// server.ts
var app = express();
var server = http.createServer(app);
var PORT = process.env.PORT ? Number(process.env.PORT) : 3e3;
var APP_ROOT = process.env.GFX_APP_PATH || process.cwd();
var DATA_DIR = process.env.GFX_DATA_DIR || process.cwd();
dotenv.config();
dotenv.config({ path: path3.join(DATA_DIR, ".env") });
app.use(express.json({ limit: "150mb" }));
registerAuthRoutes(app, DATA_DIR);
var WORKSPACE_BACKUP_FILE = path3.join(DATA_DIR, "workspace-backup.json");
var broadcastState = {
  activeItemId: null,
  onAirItems: [],
  channelStates: {},
  outputConfig: {
    resolution: "1080p60",
    width: 1920,
    height: 1080,
    fps: 60,
    backgroundMode: "transparent",
    showSafeAreas: false,
    safeAreaMargin: 80,
    decklinkOnline: false
  },
  scoreboard: {
    sport: "football",
    competition: "PREMIER LEAGUE",
    homeTeam: { name: "MAN UNITED", shortName: "MUN", score: 2, color: "#DC0505", fouls: 4 },
    awayTeam: { name: "CHELSEA", shortName: "CHE", score: 1, color: "#0055FF", fouls: 6 },
    period: "64:27",
    clockSeconds: 64 * 60 + 27,
    clockRunning: false,
    clockDirection: "up",
    addedTime: "+4'",
    additionalTime: "+4'",
    stoppageTimeActive: true
  }
};
function handleBroadcastMessage(parsed) {
  if (!parsed || !parsed.type) return;
  if (parsed.type === "TAKE_IN" && parsed.payload) {
    const item = parsed.payload;
    const index = broadcastState.onAirItems.findIndex(
      (i) => i.id === item.id || item.graphicId && i.graphic?.id === item.graphicId
    );
    if (index >= 0) {
      broadcastState.onAirItems[index] = {
        ...broadcastState.onAirItems[index],
        ...item,
        state: "ON_AIR",
        updatedAt: Date.now()
      };
    } else {
      broadcastState.onAirItems.push({
        ...item,
        state: "ON_AIR",
        updatedAt: Date.now()
      });
    }
  } else if (parsed.type === "TAKE_OUT" && parsed.payload) {
    broadcastState.onAirItems = broadcastState.onAirItems.filter(
      (i) => i.id !== parsed.payload.id && (!parsed.payload.graphicId || i.graphic?.id !== parsed.payload.graphicId)
    );
  } else if (parsed.type === "CUT_OUT" && parsed.payload) {
    broadcastState.onAirItems = broadcastState.onAirItems.filter(
      (i) => i.id !== parsed.payload.id && (!parsed.payload.graphicId || i.graphic?.id !== parsed.payload.graphicId)
    );
  } else if (parsed.type === "CLEAR_ALL") {
    broadcastState.onAirItems = [];
  } else if (parsed.type === "UPDATE_DATA" && parsed.payload) {
    const { id, key, value } = parsed.payload;
    broadcastState.onAirItems = broadcastState.onAirItems.map((i) => {
      if (i.id === id) {
        return {
          ...i,
          overrideData: { ...i.overrideData || {}, [key]: value }
        };
      }
      return i;
    });
  } else if (parsed.type === "UPDATE_DATA_BATCH" && parsed.payload) {
    const { id, updates } = parsed.payload;
    if (id && updates && typeof updates === "object") {
      broadcastState.onAirItems = broadcastState.onAirItems.map((i) => {
        if (i.id !== id) return i;
        const data = updates;
        return {
          ...i,
          overrideData: { ...i.overrideData || {}, ...data },
          graphic: {
            ...i.graphic,
            dataBindings: { ...i.graphic?.dataBindings || {}, ...data },
            layers: (i.graphic?.layers || []).map((layer) => {
              const value = layer.dataFieldKey ? data[layer.dataFieldKey] : void 0;
              return value === void 0 ? layer : { ...layer, text: value };
            })
          }
        };
      });
    }
  } else if (parsed.type === "UPDATE_SCOREBOARD" && parsed.payload) {
    broadcastState.scoreboard = { ...broadcastState.scoreboard || {}, ...parsed.payload };
    if (broadcastState.onAirItems && Array.isArray(broadcastState.onAirItems)) {
      broadcastState.onAirItems = broadcastState.onAirItems.map((item) => {
        const isMatchGraphic = item.graphic?.category === "scorebug" || item.graphic?.category === "lower_third" || item.graphic?.category === "fullscreen" || item.graphic?.id?.includes("scorebug") || item.graphic?.id?.includes("football");
        if (isMatchGraphic) {
          return {
            ...item,
            overrideData: { ...item.overrideData || {}, ...parsed.payload },
            graphic: {
              ...item.graphic,
              dataBindings: { ...item.graphic?.dataBindings || {}, ...parsed.payload }
            }
          };
        }
        return item;
      });
    }
  } else if (parsed.type === "UPDATE_OUTPUT_CONFIG" && parsed.payload) {
    broadcastState.outputConfig = { ...broadcastState.outputConfig, ...parsed.payload };
  } else if (parsed.type === "FULL_STATE_SYNC" && parsed.payload) {
    if (parsed.payload.outputConfig) {
      broadcastState.outputConfig = { ...broadcastState.outputConfig, ...parsed.payload.outputConfig };
    }
    if (parsed.payload.onAirItems) {
      broadcastState.onAirItems = parsed.payload.onAirItems;
    } else if (parsed.payload.rundown) {
      broadcastState.onAirItems = parsed.payload.rundown.filter(
        (i) => i.state === "ON_AIR" || i.state === "TAKING_IN"
      );
    }
  }
}
var wss = new WebSocketServer({ server, path: "/ws" });
wss.on("connection", (ws) => {
  console.log("[Broadcast WS] New client connected");
  ws.send(
    JSON.stringify({
      type: "SYNC_STATE",
      timestamp: Date.now(),
      payload: broadcastState
    })
  );
  ws.on("message", (message) => {
    try {
      const parsed = JSON.parse(message.toString());
      handleBroadcastMessage(parsed);
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(message.toString());
        }
      });
    } catch (err) {
      console.error("[Broadcast WS] Message error:", err);
    }
  });
  ws.on("close", () => {
    console.log("[Broadcast WS] Client disconnected");
  });
});
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "WebCG Broadcast Studio Engine",
    uptimeSeconds: Math.floor(process.uptime()),
    connectedWsClients: wss.clients.size,
    onAirCount: broadcastState.onAirItems.length
  });
});
var currencyRatesCache = null;
app.get("/api/currency-rates/ugx", async (_req, res) => {
  if (currencyRatesCache && currencyRatesCache.expiresAt > Date.now()) {
    return res.json(currencyRatesCache.payload);
  }
  const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
  let apiPayload;
  try {
    const response = await fetch("https://bou.or.ug/api/interest-rate?populate=chart.chart.file.file", {
      signal: AbortSignal.timeout(1e4)
    });
    if (!response.ok) {
      console.error(`[Currency Rates] Bank of Uganda API returned HTTP ${response.status}.`);
      return res.status(502).json({ error: "Bank of Uganda rates catalogue is unavailable." });
    }
    apiPayload = await response.json();
  } catch (error) {
    console.error("[Currency Rates] Bank of Uganda API request failed:", error);
    return res.status(502).json({ error: "Bank of Uganda rates catalogue is unreachable or invalid." });
  }
  const document = isRecord(apiPayload) && isRecord(apiPayload.data) ? apiPayload.data : null;
  const categories = document && Array.isArray(document.chart) ? document.chart : [];
  const majorRates = categories.find(
    (category) => isRecord(category) && category.category === "Major Rates"
  );
  const charts = isRecord(majorRates) && Array.isArray(majorRates.chart) ? majorRates.chart : [];
  const majorExchangeRates = charts.find(
    (chart) => isRecord(chart) && chart.title === "Major Exchange Rates"
  );
  const fileContainer = isRecord(majorExchangeRates) && isRecord(majorExchangeRates.file) ? majorExchangeRates.file : null;
  const fileDetails = fileContainer && isRecord(fileContainer.file) ? fileContainer.file : null;
  const workbookPath = fileDetails?.url;
  if (typeof workbookPath !== "string") {
    console.error("[Currency Rates] Bank of Uganda catalogue has no Major Exchange Rates workbook.");
    return res.status(502).json({ error: "Bank of Uganda rates catalogue has no published workbook." });
  }
  let workbookUrl;
  try {
    workbookUrl = new URL(workbookPath, "https://bou.or.ug");
  } catch (error) {
    console.error("[Currency Rates] Bank of Uganda workbook URL is invalid:", error);
    return res.status(502).json({ error: "Bank of Uganda published an invalid workbook URL." });
  }
  if (workbookUrl.origin !== "https://bou.or.ug" || !workbookUrl.pathname.startsWith("/uploads/")) {
    console.error("[Currency Rates] Bank of Uganda workbook URL is outside the official uploads host.");
    return res.status(502).json({ error: "Bank of Uganda published an untrusted workbook URL." });
  }
  let workbookResponse;
  try {
    workbookResponse = await fetch(workbookUrl, { signal: AbortSignal.timeout(15e3) });
  } catch (error) {
    console.error("[Currency Rates] Bank of Uganda workbook download failed:", error);
    return res.status(502).json({ error: "Bank of Uganda rates workbook is unreachable." });
  }
  if (!workbookResponse.ok) {
    console.error(`[Currency Rates] Bank of Uganda workbook returned HTTP ${workbookResponse.status}.`);
    return res.status(502).json({ error: "Bank of Uganda rates workbook could not be downloaded." });
  }
  let workbook;
  try {
    const workbookBuffer = Buffer.from(await workbookResponse.arrayBuffer());
    if (workbookBuffer.length === 0 || workbookBuffer.length > 10 * 1024 * 1024) {
      throw new Error(`Unexpected workbook size: ${workbookBuffer.length} bytes.`);
    }
    workbook = XLSX.read(workbookBuffer, { type: "buffer", cellDates: true });
  } catch (error) {
    console.error("[Currency Rates] Bank of Uganda workbook could not be parsed:", error);
    return res.status(502).json({ error: "Bank of Uganda published an unreadable rates workbook." });
  }
  const ratesSheetName = workbook.SheetNames.find((name) => name.toUpperCase() === "RATES");
  const ratesSheet = ratesSheetName ? workbook.Sheets[ratesSheetName] : null;
  if (!ratesSheet) {
    console.error("[Currency Rates] Bank of Uganda workbook is missing its RATES sheet.");
    return res.status(502).json({ error: "Bank of Uganda rates workbook has an unexpected layout." });
  }
  const rows = XLSX.utils.sheet_to_json(ratesSheet, { header: 1, raw: true, defval: "" });
  const rateDateRow = rows.find(
    (row) => typeof row[1] === "string" && row[1].trim().startsWith("EXCHANGE RATES FOR")
  );
  const rawRateDate = rateDateRow?.[2];
  let rateDate = null;
  if (rawRateDate instanceof Date && Number.isFinite(rawRateDate.getTime())) {
    rateDate = rawRateDate.toISOString().slice(0, 10);
  } else if (typeof rawRateDate === "number") {
    const parsedDate = XLSX.SSF.parse_date_code(rawRateDate);
    if (parsedDate) {
      rateDate = `${parsedDate.y}-${String(parsedDate.m).padStart(2, "0")}-${String(parsedDate.d).padStart(2, "0")}`;
    }
  } else if (typeof rawRateDate === "string" && Number.isFinite(Date.parse(rawRateDate))) {
    rateDate = new Date(rawRateDate).toISOString().slice(0, 10);
  }
  if (!rateDate) {
    console.error("[Currency Rates] Bank of Uganda workbook is missing a valid exchange-rate date.");
    return res.status(502).json({ error: "Bank of Uganda workbook has no valid exchange-rate date." });
  }
  const rateRows = [
    { code: "USD", matches: (label) => /U\.?S\.?\s*DOLLAR/.test(label) && label.includes("UGANDA SHILLINGS") },
    { code: "GBP", matches: (label) => label.includes("POUND STERLING (GBP)") },
    { code: "KES", matches: (label) => label.includes("KENYA SHILLINGS (KES)") },
    { code: "TZS", matches: (label) => label.includes("TANZANIA SHILLINGS (TZS)") }
  ];
  const rates = {};
  for (const { code, matches } of rateRows) {
    const row = rows.find((candidate) => typeof candidate[1] === "string" && matches(candidate[1].toUpperCase()));
    const middleRate = row?.[3];
    if (typeof middleRate !== "number" || !Number.isFinite(middleRate) || middleRate <= 0) {
      console.error(`[Currency Rates] Bank of Uganda workbook has no valid ${code} middle rate.`);
      return res.status(502).json({ error: `Bank of Uganda workbook has no valid ${code} middle rate.` });
    }
    rates[code] = middleRate;
  }
  const result = {
    baseCurrency: "UGX",
    rates,
    updatedAt: `${rateDate}T00:00:00.000Z`,
    source: "Bank of Uganda",
    rateType: "daily middle rates"
  };
  currencyRatesCache = { expiresAt: Date.now() + 55e3, payload: result };
  return res.json(result);
});
app.get("/api/state", (req, res) => {
  res.json(broadcastState);
});
app.post("/api/state", (req, res) => {
  if (req.body) {
    if (req.body.onAirItems) broadcastState.onAirItems = req.body.onAirItems;
    if (req.body.outputConfig) {
      broadcastState.outputConfig = { ...broadcastState.outputConfig, ...req.body.outputConfig };
    }
    if (req.body.scoreboard) broadcastState.scoreboard = req.body.scoreboard;
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(
          JSON.stringify({
            type: "SYNC_STATE",
            timestamp: Date.now(),
            payload: broadcastState
          })
        );
      }
    });
  }
  res.json({ success: true, broadcastState });
});
var gpuOutputServerConfig = {
  outputName: "GraphicsStudio_Main",
  resolution: { width: 1920, height: 1080 },
  fps: 60,
  alphaEnabled: true,
  alphaMode: "straight",
  sharedHandle: "0x" + Math.floor(Math.random() * 16777215).toString(16).toUpperCase(),
  backend: "DirectX 11 Shared Texture (D3D11)",
  latencyMs: 0.8,
  receiversCount: 1
};
app.get("/api/gpu-output/status", (req, res) => {
  res.json({
    status: "ok",
    isElectron: false,
    backend: "DirectX 11 / Spout2 GPU Texture Sharing",
    latencyMs: gpuOutputServerConfig.latencyMs,
    targetFps: gpuOutputServerConfig.fps,
    config: gpuOutputServerConfig,
    receiversCount: gpuOutputServerConfig.receiversCount
  });
});
app.post("/api/gpu-output/config", (req, res) => {
  const updates = req.body || {};
  gpuOutputServerConfig = { ...gpuOutputServerConfig, ...updates };
  res.json({ success: true, config: gpuOutputServerConfig });
});
app.post("/api/broadcast", (req, res) => {
  const message = req.body;
  if (!message || !message.type) {
    return res.status(400).json({ error: "Missing message.type" });
  }
  handleBroadcastMessage(message);
  const serialized = JSON.stringify(message);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  });
  res.json({ success: true, timestamp: Date.now() });
});
app.get("/api/data/sample-feed", (req, res) => {
  res.json({
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    breaking: "SPORTS HIGHLIGHT: Arsenal leads 2-1 in London Derby",
    weather: { city: "London", temp: "18\xB0C", condition: "Partly Cloudy" },
    stocks: [
      { symbol: "AAPL", price: "$224.30", change: "+1.2%" },
      { symbol: "GOOGL", price: "$182.15", change: "+2.4%" },
      { symbol: "MSFT", price: "$432.80", change: "+0.8%" }
    ]
  });
});
app.get("/api/sports/fixtures", async (req, res) => {
  try {
    const country = req.query.country || req.query.league || "england";
    const matchday = req.query.matchday;
    const result = await fetchOnlineFixtures(country, matchday);
    res.json({
      success: true,
      ...result,
      leagues: TOP_5_LEAGUES
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
var liveFootballAggregateCache = /* @__PURE__ */ new Map();
var liveFootballAggregateInFlight = /* @__PURE__ */ new Map();
app.get(["/api/sports/top-five-europe/fixtures", "/api/sports/football/competitions/fixtures"], async (req, res) => {
  try {
    const hasSelection = req.query.competitionIds !== void 0;
    const rawSelection = req.query.competitionIds;
    const selectedCompetitionIds = hasSelection ? String(rawSelection).split(",").map((id) => id.trim()).filter(Boolean) : void 0;
    const cacheKey = selectedCompetitionIds === void 0 ? "all" : `selected:${[...selectedCompetitionIds].sort().join(",")}`;
    const cached = liveFootballAggregateCache.get(cacheKey);
    if (cached && Date.now() - cached.storedAt < 500) {
      res.json(cached.payload);
      return;
    }
    let request = liveFootballAggregateInFlight.get(cacheKey);
    if (!request) {
      request = fetchLiveScoreFeed(selectedCompetitionIds);
      liveFootballAggregateInFlight.set(cacheKey, request);
    }
    try {
      const payload = await request;
      liveFootballAggregateCache.set(cacheKey, { storedAt: Date.now(), payload });
      res.json(payload);
    } finally {
      if (liveFootballAggregateInFlight.get(cacheKey) === request) {
        liveFootballAggregateInFlight.delete(cacheKey);
      }
    }
  } catch (error) {
    res.status(502).json({ success: false, error: error?.message || "Could not load LiveScore football fixtures." });
  }
});
var customNewsSources = [];
app.get("/api/news/sources", (req, res) => {
  const filteredDefaults = DEFAULT_NEWS_SOURCES.filter(
    (s) => !isExcludedNewsSource(s.name, s.url, s.category)
  );
  const filteredCustom = customNewsSources.filter(
    (s) => !isExcludedNewsSource(s.name, s.url, s.category)
  );
  res.json({
    defaultSources: filteredDefaults,
    customSources: filteredCustom,
    allSources: [...filteredDefaults, ...filteredCustom]
  });
});
app.post("/api/news/sources", (req, res) => {
  const { name, url, category } = req.body || {};
  if (!name || !url) {
    return res.status(400).json({ error: "Name and URL are required" });
  }
  if (isExcludedNewsSource(String(name), String(url), String(category || ""))) {
    return res.status(400).json({
      error: "This source has been excluded from news sources."
    });
  }
  const id = "src_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
  const newSource = {
    id,
    name: String(name).trim(),
    url: String(url).trim(),
    category: category || "Custom",
    isCustom: true
  };
  customNewsSources.push(newSource);
  res.json({ success: true, source: newSource });
});
app.delete("/api/news/sources/:id", (req, res) => {
  const { id } = req.params;
  customNewsSources = customNewsSources.filter((s) => s.id !== id);
  res.json({ success: true, id });
});
app.get("/api/news/status", async (req, res) => {
  try {
    const status = await getNewsSystemStatus();
    res.json({ success: true, ...status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
app.post("/api/news/sync", async (req, res) => {
  try {
    const syncResult = await syncAllNewsSourcesToCache();
    res.json({ success: true, ...syncResult, syncedAt: Date.now() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
app.post("/api/news/fetch", async (req, res) => {
  try {
    const { url, count = 20 } = req.body || {};
    if (!url) {
      return res.status(400).json({ error: "News URL or source is required" });
    }
    const result = await fetchNewsHeadlines(url, Number(count) || 20);
    res.json({
      success: true,
      ...result,
      timestamp: Date.now()
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to fetch news headlines"
    });
  }
});
app.get("/api/news/all-stories", async (req, res) => {
  try {
    const count = Number(req.query.count) || 50;
    const category = typeof req.query.category === "string" ? req.query.category : void 0;
    const storiesBySource = await getAllSourcesWithHeadlines(customNewsSources, count, category);
    res.json({
      success: true,
      timestamp: Date.now(),
      sourcesCount: storiesBySource.length,
      totalHeadlines: storiesBySource.reduce((acc, s) => acc + (s.headlines?.length || 0), 0),
      sources: storiesBySource
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to retrieve all news sources and stories"
    });
  }
});
app.get("/api/workspace-backup", (req, res) => {
  try {
    if (fs3.existsSync(WORKSPACE_BACKUP_FILE)) {
      const raw = fs3.readFileSync(WORKSPACE_BACKUP_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      return res.json({ success: true, backup: parsed });
    }
    return res.json({ success: true, backup: null });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
app.post("/api/workspace-backup", (req, res) => {
  try {
    const payload = req.body;
    if (!payload) {
      return res.status(400).json({ success: false, error: "Missing backup payload" });
    }
    fs3.writeFileSync(WORKSPACE_BACKUP_FILE, JSON.stringify(payload), "utf-8");
    return res.json({ success: true, savedAt: Date.now() });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
var BRAND_LOGO_FILE = path3.join(DATA_DIR, "brand-logo.json");
app.get("/api/brand-logo", (req, res) => {
  try {
    if (fs3.existsSync(BRAND_LOGO_FILE)) {
      return res.json({ success: true, logo: JSON.parse(fs3.readFileSync(BRAND_LOGO_FILE, "utf-8")).logo || null });
    }
    return res.json({ success: true, logo: null });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
app.post("/api/brand-logo", (req, res) => {
  try {
    const logo = req.body?.logo;
    if (logo === null || logo === "") {
      if (fs3.existsSync(BRAND_LOGO_FILE)) fs3.unlinkSync(BRAND_LOGO_FILE);
      return res.json({ success: true });
    }
    if (typeof logo !== "string" || !/^data:image\/(png|jpe?g|svg\+xml|webp|gif);base64,/i.test(logo)) {
      return res.status(400).json({ success: false, error: "Logo must be an image data URL" });
    }
    fs3.writeFileSync(BRAND_LOGO_FILE, JSON.stringify({ logo }), "utf-8");
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      root: APP_ROOT,
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path3.join(APP_ROOT, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path3.join(distPath, "index.html"));
    });
  }
  const host = process.env.HOST || "0.0.0.0";
  server.listen(PORT, host, () => {
    const address = server.address();
    const boundPort = address && typeof address === "object" ? address.port : PORT;
    console.log(`[WebCG Studio] Broadcast Server running on http://${host}:${boundPort}`);
    console.log(`[WebCG Studio] WebSocket Signaling active on ws://${host}:${boundPort}/ws`);
    if (process.send) process.send({ type: "ready", port: boundPort });
  });
}
start();
