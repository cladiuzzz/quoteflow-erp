-- ============================================================================
-- QuoteFlow ERP - V2 Realistic B2B Seed Data
-- 3 Warehouses, 12 Products, Multi-Warehouse Balances, Kardex & B2B Quotes
-- ============================================================================

INSERT INTO warehouses (code, name, city, address, manager_name, active) VALUES
('ALM-LIM', 'Almacén Central Lima', 'Lima', 'Av. Argentina 2840, Cercado de Lima', 'Carlos Mendoza', TRUE),
('ALM-AQP', 'Hub Logístico Arequipa', 'Arequipa', 'Parque Industrial Río Seco Mz. C Lt. 8', 'Valeria Quispe', TRUE),
('ALM-TRU', 'Centro Distribución Trujillo', 'Trujillo', 'Av. Industrial 1120, La Esperanza', 'Diego Paredes', TRUE);

INSERT INTO products (sku, name, description, category, unit, cost_price, sale_price, min_stock, active) VALUES
('QF-NET-001', 'Switch Cisco Catalyst 1000 24P PoE+', 'Switch administrable Layer 2 de 24 puertos Gigabit PoE+ 195W con 4 SFP', 'Redes & Servidores', 'UND', 1850.00, 2690.00, 10, TRUE),
('QF-NET-002', 'Firewall Fortinet FortiGate 60F', 'Appliance de seguridad perimetral NGFW con SD-WAN integrado', 'Redes & Servidores', 'UND', 2200.00, 3250.00, 8, TRUE),
('QF-NET-003', 'Access Point Ubiquiti UniFi U6 Pro', 'Punto de acceso Wi-Fi 6 empresarial dual-band hasta 5.3 Gbps', 'Redes & Servidores', 'UND', 490.00, 740.00, 20, TRUE),
('QF-PWR-001', 'UPS APC Smart-UPS 3000VA Rack 2U', 'Sistema de energía ininterrumpida senoidal pura con tarjeta de red', 'Energía & UPS', 'UND', 3400.00, 4890.00, 6, TRUE),
('QF-PWR-002', 'Estabilizador Sólido Forza 5kVA Trifásico', 'Regulador industrial de voltaje con protección de sobretensión', 'Energía & UPS', 'UND', 1420.00, 2150.00, 8, TRUE),
('QF-SRV-001', 'Servidor Dell PowerEdge R350 Xeon E-2336', 'Servidor rack 1U, 32GB ECC RAM, 2x 960GB SSD Enterprise', 'Redes & Servidores', 'UND', 6800.00, 9450.00, 4, TRUE),
('QF-SEC-001', 'Cámara IP Hikvision DarkFighter 4MP Domo', 'Cámara antivandálica IK10 IP67 con analítica AcuSense', 'Seguridad Electrónica', 'UND', 380.00, 595.00, 25, TRUE),
('QF-SEC-002', 'NVR Hikvision 32 Canales 4K RAID', 'Grabador de video en red hasta 4 bahías SATA empresarial', 'Seguridad Electrónica', 'UND', 1150.00, 1790.00, 6, TRUE),
('QF-CAB-001', 'Bobina Cable UTP Cat6A Panduit 305m LSZH', 'Cableado estructurado certificado 10Gbps libre de halógenos', 'Cableado & Rack', 'CAJ', 620.00, 950.00, 18, TRUE),
('QF-CAB-002', 'Gabinete Rack 42U 800x1000mm Perforado', 'Gabinete para data center con ventiladores y PDU 12 tomas', 'Cableado & Rack', 'UND', 2100.00, 3190.00, 5, TRUE),
('QF-AUT-001', 'PLC Siemens SIMATIC S7-1200 CPU 1214C', 'Controlador lógico programable industrial DC/DC/DC con Profinet', 'Automatización', 'UND', 1680.00, 2490.00, 8, TRUE),
('QF-AUT-002', 'Panel HMI Siemens KTP700 Basic 7"', 'Pantalla táctil industrial a color con interfaz Ethernet', 'Automatización', 'UND', 1290.00, 1980.00, 10, TRUE);

-- Multi-warehouse inventory balances (deliberately including OPTIMAL, LOW, and CRITICAL items)
INSERT INTO inventory_balances (warehouse_id, product_id, quantity) VALUES
-- Switch Cisco (min 10) -> Total 26 (OPTIMAL)
(1, 1, 16), (2, 1, 6), (3, 1, 4),
-- FortiGate 60F (min 8) -> Total 5 (CRITICAL)
(1, 2, 3), (2, 2, 2), (3, 2, 0),
-- UniFi U6 Pro (min 20) -> Total 48 (OPTIMAL)
(1, 3, 28), (2, 3, 12), (3, 3, 8),
-- UPS APC 3000VA (min 6) -> Total 4 (CRITICAL)
(1, 4, 3), (2, 4, 1), (3, 4, 0),
-- Estabilizador 5kVA (min 8) -> Total 11 (LOW - near threshold)
(1, 5, 6), (2, 5, 3), (3, 5, 2),
-- Dell PowerEdge R350 (min 4) -> Total 7 (OPTIMAL)
(1, 6, 5), (2, 6, 2), (3, 6, 0),
-- Cámara IP 4MP (min 25) -> Total 64 (OPTIMAL)
(1, 7, 36), (2, 7, 16), (3, 7, 12),
-- NVR 32CH (min 6) -> Total 9 (LOW)
(1, 8, 5), (2, 8, 2), (3, 8, 2),
-- Bobina Cat6A Panduit (min 18) -> Total 12 (CRITICAL)
(1, 9, 7), (2, 9, 3), (3, 9, 2),
-- Gabinete Rack 42U (min 5) -> Total 9 (OPTIMAL)
(1, 10, 6), (2, 10, 2), (3, 10, 1),
-- PLC Siemens S7-1200 (min 8) -> Total 6 (CRITICAL)
(1, 11, 4), (2, 11, 2), (3, 11, 0),
-- HMI KTP700 (min 10) -> Total 15 (OPTIMAL)
(1, 12, 9), (2, 12, 4), (3, 12, 2);

-- Realistic historical Kardex movements across recent months for analytics & auditability
INSERT INTO stock_movements (reference_code, product_id, warehouse_id, target_warehouse_id, movement_type, quantity, unit_cost, previous_stock, resulting_stock, reason, performed_by, created_at) VALUES
('OC-2026-0112', 1, 1, NULL, 'IN', 20, 1850.00, 4, 24, 'Compra importación mayorista Ingram Micro', 'Carlos Mendoza', NOW() - INTERVAL '140 days'),
('GD-2026-0301', 1, 1, NULL, 'OUT', 8, 1850.00, 24, 16, 'Despacho proyecto red corporativa Minera Sur', 'Carlos Mendoza', NOW() - INTERVAL '128 days'),
('OC-2026-0148', 3, 1, NULL, 'IN', 40, 490.00, 10, 50, 'Reposición stock Q3 Wi-Fi 6 empresarial', 'Carlos Mendoza', NOW() - INTERVAL '110 days'),
('TR-2026-0041', 3, 1, 2, 'TRANSFER_OUT', 12, 490.00, 50, 38, 'Abastecimiento Hub Arequipa', 'Carlos Mendoza', NOW() - INTERVAL '104 days'),
('TR-2026-0041', 3, 2, 1, 'TRANSFER_IN', 12, 490.00, 0, 12, 'Recepción transferencia desde Lima Central', 'Valeria Quispe', NOW() - INTERVAL '104 days'),
('GD-2026-0415', 3, 1, NULL, 'OUT', 10, 490.00, 38, 28, 'Entrega cliente Clínica San Pablo', 'Carlos Mendoza', NOW() - INTERVAL '92 days'),
('OC-2026-0190', 7, 1, NULL, 'IN', 50, 380.00, 14, 64, 'Compra lote cámaras DarkFighter', 'Carlos Mendoza', NOW() - INTERVAL '85 days'),
('GD-2026-0488', 7, 1, NULL, 'OUT', 28, 380.00, 64, 36, 'Despacho licitación videovigilancia municipal', 'Carlos Mendoza', NOW() - INTERVAL '76 days'),
('OC-2026-0214', 4, 1, NULL, 'IN', 10, 3400.00, 2, 12, 'Reposición UPS Rack 3000VA', 'Carlos Mendoza', NOW() - INTERVAL '65 days'),
('GD-2026-0522', 4, 1, NULL, 'OUT', 9, 3400.00, 12, 3, 'Despacho equipamiento Data Center Financiera Andes', 'Carlos Mendoza', NOW() - INTERVAL '52 days'),
('OC-2026-0251', 9, 1, NULL, 'IN', 25, 620.00, 5, 30, 'Compra bobinas Cat6A Panduit', 'Carlos Mendoza', NOW() - INTERVAL '45 days'),
('GD-2026-0590', 9, 1, NULL, 'OUT', 23, 620.00, 30, 7, 'Entrega cableado estructurado Torre Empresarial', 'Carlos Mendoza', NOW() - INTERVAL '34 days'),
('OC-2026-0289', 6, 1, NULL, 'IN', 6, 6800.00, 2, 8, 'Ingreso servidores Dell PowerEdge R350', 'Carlos Mendoza', NOW() - INTERVAL '26 days'),
('GD-2026-0611', 6, 1, NULL, 'OUT', 3, 6800.00, 8, 5, 'Despacho cluster virtualización Agroindustrial Norte', 'Carlos Mendoza', NOW() - INTERVAL '18 days'),
('GD-2026-0634', 2, 1, NULL, 'OUT', 5, 2200.00, 8, 3, 'Despacho renovación firewalls sucursales', 'Carlos Mendoza', NOW() - INTERVAL '11 days'),
('OC-2026-0302', 12, 1, NULL, 'IN', 12, 1290.00, 3, 15, 'Reposición paneles HMI Siemens', 'Carlos Mendoza', NOW() - INTERVAL '7 days'),
('GD-2026-0650', 12, 1, NULL, 'OUT', 6, 1290.00, 15, 9, 'Despacho línea automatización Planta Callao', 'Carlos Mendoza', NOW() - INTERVAL '4 days'),
('GD-2026-0662', 11, 1, NULL, 'OUT', 4, 1680.00, 8, 4, 'Entrega urgente PLCs S7-1200 Pesquera Pacífico', 'Carlos Mendoza', NOW() - INTERVAL '2 days');

-- Realistic B2B Quotes with IGV 18% and margin tracking
INSERT INTO quotes (quote_code, customer_name, customer_ruc, customer_email, warehouse_id, currency, subtotal, discount_percent, discount_amount, igv_rate, igv_amount, total_amount, total_cost, gross_margin_amount, gross_margin_percent, status, valid_until, notes, created_at) VALUES
('COT-2026-0041', 'Compañía Minera Antapaccay S.A.', '20114915026', 'compras.ti@antapaccay.pe', 1, 'PEN', 37610.00, 5.00, 1880.50, 0.1800, 6431.31, 42160.81, 25820.00, 9909.50, 27.73, 'APPROVED', CURRENT_DATE + 15, 'Entrega en 48h en almacén Lima. Incluye garantía 3 años.', NOW() - INTERVAL '14 days'),
('COT-2026-0042', 'Clínica Internacional S.A.', '20100054184', 'logistica@clinicainternacional.pe', 1, 'PEN', 24070.00, 3.00, 722.10, 0.1800, 4202.62, 27550.52, 16120.00, 7227.90, 30.96, 'APPROVED', CURRENT_DATE + 20, 'Instalación programada en sede San Borja.', NOW() - INTERVAL '9 days'),
('COT-2026-0043', 'Agroindustrial Camposol S.A.', '20340584237', 'proyectos@camposol.com.pe', 3, 'PEN', 17320.00, 4.00, 692.80, 0.1800, 2992.90, 19620.10, 11700.00, 4927.20, 29.63, 'SENT', CURRENT_DATE + 10, 'Cotización para automatización de planta empaque Trujillo.', NOW() - INTERVAL '5 days'),
('COT-2026-0044', 'Financiera Confianza S.A.A.', '20228310935', 'infraestructura@confianza.pe', 2, 'PEN', 28470.00, 6.00, 1708.20, 0.1800, 4817.12, 31578.92, 19600.00, 7161.80, 26.76, 'SENT', CURRENT_DATE + 12, 'Renovación energética y seguridad perimetral sede Arequipa.', NOW() - INTERVAL '2 days'),
('COT-2026-0045', 'Constructora Cosapi S.A.', '20100082391', 'abastecimiento@cosapi.com.pe', 1, 'PEN', 14210.00, 0.00, 0.00, 0.1800, 2557.80, 16767.80, 9160.00, 5050.00, 35.54, 'DRAFT', CURRENT_DATE + 15, 'Pendiente confirmación de metraje cableado Cat6A.', NOW() - INTERVAL '1 day');

INSERT INTO quote_items (quote_id, product_id, product_sku, product_name, quantity, unit_cost, unit_price, discount_percent, line_subtotal, line_cost, line_margin) VALUES
-- COT-2026-0041
(1, 6, 'QF-SRV-001', 'Servidor Dell PowerEdge R350 Xeon E-2336', 2, 6800.00, 9450.00, 0.00, 18900.00, 13600.00, 5300.00),
(1, 1, 'QF-NET-001', 'Switch Cisco Catalyst 1000 24P PoE+', 4, 1850.00, 2690.00, 0.00, 10760.00, 7400.00, 3360.00),
(1, 9, 'QF-CAB-001', 'Bobina Cable UTP Cat6A Panduit 305m LSZH', 5, 620.00, 950.00, 0.00, 4750.00, 3100.00, 1650.00),
(1, 10, 'QF-CAB-002', 'Gabinete Rack 42U 800x1000mm Perforado', 1, 2100.00, 3200.00, 0.00, 3200.00, 2100.00, 1100.00),
-- COT-2026-0042
(2, 3, 'QF-NET-003', 'Access Point Ubiquiti UniFi U6 Pro', 15, 490.00, 740.00, 0.00, 11100.00, 7350.00, 3750.00),
(2, 7, 'QF-SEC-001', 'Cámara IP Hikvision DarkFighter 4MP Domo', 16, 380.00, 595.00, 0.00, 9520.00, 6080.00, 3440.00),
(2, 8, 'QF-SEC-002', 'NVR Hikvision 32 Canales 4K RAID', 2, 1150.00, 1725.00, 0.00, 3450.00, 2300.00, 1150.00),
-- COT-2026-0043
(3, 11, 'QF-AUT-001', 'PLC Siemens SIMATIC S7-1200 CPU 1214C', 4, 1680.00, 2490.00, 0.00, 9960.00, 6720.00, 3240.00),
(3, 12, 'QF-AUT-002', 'Panel HMI Siemens KTP700 Basic 7"', 4, 1290.00, 1840.00, 0.00, 7360.00, 5160.00, 2200.00),
-- COT-2026-0044
(4, 4, 'QF-PWR-001', 'UPS APC Smart-UPS 3000VA Rack 2U', 3, 3400.00, 4890.00, 0.00, 14670.00, 10200.00, 4470.00),
(4, 2, 'QF-NET-002', 'Firewall Fortinet FortiGate 60F', 3, 2200.00, 3250.00, 0.00, 9750.00, 6600.00, 3150.00),
(4, 5, 'QF-PWR-002', 'Estabilizador Sólido Forza 5kVA Trifásico', 2, 1420.00, 2025.00, 0.00, 4050.00, 2840.00, 1210.00),
-- COT-2026-0045
(5, 9, 'QF-CAB-001', 'Bobina Cable UTP Cat6A Panduit 305m LSZH', 8, 620.00, 950.00, 0.00, 7600.00, 4960.00, 2640.00),
(5, 7, 'QF-SEC-001', 'Cámara IP Hikvision DarkFighter 4MP Domo', 11, 380.00, 600.91, 0.00, 6610.00, 4180.00, 2430.00);
