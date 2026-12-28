package com.quoteflow.erp.infrastructure.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI quoteFlowOpenApi() {
        return new OpenAPI()
            .info(new Info()
                .title("QuoteFlow ERP API")
                .version("1.0.0")
                .description("API REST corporativa para gestión de inventario multi-almacén, kardex valorizado y cotizaciones B2B con cálculo automático de IGV (18%) y márgenes en tiempo real.")
                .contact(new Contact()
                    .name("QuoteFlow ERP Engineering")
                    .email("engineering@quoteflow-erp.dev"))
                .license(new License()
                    .name("MIT License")
                    .url("https://opensource.org/licenses/MIT")))
            .servers(List.of(
                new Server().url("http://localhost:8080").description("Local Development / Docker")
            ));
    }
}
