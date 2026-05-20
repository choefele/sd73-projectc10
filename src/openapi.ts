const errorResponse = {
  description: "Error response",
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["error"],
        properties: { error: { type: "string" } },
      },
    },
  },
};

const timestamps = {
  createdAt: { type: "string", format: "date-time" },
  updatedAt: { type: "string", format: "date-time" },
};

const userRequest = {
  type: "object",
  required: ["name", "email", "clerkUserId"],
  properties: {
    name: { type: "string" },
    email: { type: "string", format: "email" },
    clerkUserId: { type: "string" },
  },
};

const categoryRequest = {
  type: "object",
  required: ["name"],
  properties: {
    name: { type: "string" },
  },
};

const productRequest = {
  type: "object",
  required: ["name", "description", "price"],
  properties: {
    name: { type: "string" },
    description: { type: "string" },
    price: { type: "number", minimum: 0 },
    categoryIds: {
      type: "array",
      items: { type: "string" },
    },
  },
};

const orderRequest = {
  type: "object",
  required: ["products"],
  properties: {
    products: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["productId", "quantity"],
        properties: {
          productId: { type: "string" },
          quantity: { type: "integer", minimum: 1 },
        },
      },
    },
  },
};

const schemas = {
  User: {
    type: "object",
    required: ["id", "name", "email", "clerkUserId", "createdAt", "updatedAt"],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      email: { type: "string", format: "email" },
      clerkUserId: { type: "string" },
      ...timestamps,
    },
  },
  Category: {
    type: "object",
    required: ["id", "name", "createdAt", "updatedAt"],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      ...timestamps,
    },
  },
  Product: {
    type: "object",
    required: ["id", "name", "description", "price", "categories", "createdAt", "updatedAt"],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      description: { type: "string" },
      price: { type: "number" },
      categories: {
        type: "array",
        items: { $ref: "#/components/schemas/Category" },
      },
      ...timestamps,
    },
  },
  Order: {
    type: "object",
    required: ["id", "user", "products", "total", "createdAt", "updatedAt"],
    properties: {
      id: { type: "string" },
      user: { $ref: "#/components/schemas/User" },
      products: {
        type: "array",
        items: {
          type: "object",
          required: ["quantity", "product"],
          properties: {
            quantity: { type: "integer" },
            product: { $ref: "#/components/schemas/Product" },
          },
        },
      },
      total: { type: "number" },
      ...timestamps,
    },
  },
};

const jsonBody = (schema: object) => ({
  required: true,
  content: {
    "application/json": {
      schema,
    },
  },
});

const bearerSecurity = { security: [{ bearerAuth: [] }] };
const authErrorResponses = {
  "401": errorResponse,
  "403": errorResponse,
};

const resourcePaths = (
  collection: string,
  tag: string,
  requestSchema: object,
  responseSchema: string,
  queryParameters: object[] = [],
  protectedResource = false,
) => ({
  [`/${collection}`]: {
    get: {
      tags: [tag],
      ...(protectedResource ? bearerSecurity : {}),
      parameters: queryParameters,
      responses: {
        "200": {
          description: `${tag} list`,
          content: {
            "application/json": {
              schema: { type: "array", items: { $ref: `#/components/schemas/${responseSchema}` } },
            },
          },
        },
        ...(protectedResource ? authErrorResponses : {}),
      },
    },
    post: {
      tags: [tag],
      ...(protectedResource ? bearerSecurity : {}),
      requestBody: jsonBody(requestSchema),
      responses: {
        "201": {
          description: `${tag} created`,
          content: {
            "application/json": { schema: { $ref: `#/components/schemas/${responseSchema}` } },
          },
        },
        "400": errorResponse,
        "409": errorResponse,
        ...(protectedResource ? authErrorResponses : {}),
      },
    },
  },
  [`/${collection}/{id}`]: {
    get: {
      tags: [tag],
      ...(protectedResource ? bearerSecurity : {}),
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        "200": {
          description: `${tag} item`,
          content: {
            "application/json": { schema: { $ref: `#/components/schemas/${responseSchema}` } },
          },
        },
        "404": errorResponse,
        ...(protectedResource ? authErrorResponses : {}),
      },
    },
    put: {
      tags: [tag],
      ...(protectedResource ? bearerSecurity : {}),
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      requestBody: jsonBody(requestSchema),
      responses: {
        "200": {
          description: `${tag} updated`,
          content: {
            "application/json": { schema: { $ref: `#/components/schemas/${responseSchema}` } },
          },
        },
        "400": errorResponse,
        "404": errorResponse,
        "409": errorResponse,
        ...(protectedResource ? authErrorResponses : {}),
      },
    },
    delete: {
      tags: [tag],
      ...(protectedResource ? bearerSecurity : {}),
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        "204": { description: `${tag} deleted` },
        "404": errorResponse,
        "409": errorResponse,
        ...(protectedResource ? authErrorResponses : {}),
      },
    },
  },
});

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "eCommerce API",
    version: "1.0.0",
  },
  paths: {
    ...resourcePaths("users", "Users", userRequest, "User"),
    ...resourcePaths("categories", "Categories", categoryRequest, "Category"),
    ...resourcePaths("products", "Products", productRequest, "Product", [
      {
        name: "categoryId",
        in: "query",
        required: false,
        schema: { type: "string" },
      },
    ]),
    ...resourcePaths("orders", "Orders", orderRequest, "Order", [], true),
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas,
  },
};
