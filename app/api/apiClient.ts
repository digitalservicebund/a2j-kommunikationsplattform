import z from "zod";
import {
  parseProblemDetails,
  ValidationProblemDetails,
} from "~/api/schemas/problemDetails";
import {
  logApiErrorAndThrow,
  logParsingErrorAndThrow,
} from "~/api/utils/logApiError";
import { serverConfig } from "~/core/config/config.server";
import { AuthSession } from "~/core/services/auth/auth.types";
import { logger } from "~/core/services/logger.server";
import {
  buildSearchParams,
  type SearchParamsOptions,
} from "~/core/utils/buildSearchParams";

type ApiRequestOptions<T = unknown> = {
  authSession: AuthSession;
  path: string;
  searchParams?: SearchParamsOptions;
  method?: string;
  body?: unknown;
  eTag?: string;
  headers?: Record<string, string>;
  includeResponseETag?: boolean;
  includeResponseMeta?: boolean;
  throwOnError?: boolean;
  schema?: z.ZodType<T>;
  errorMessage?: string; // error message used for logging/parsing helpers
  responseType?: "json" | "text"; // defaults to "json"; use "text" for non-JSON bodies (e.g. XML)
};

export type ApiRequestWithETagResult<T> = {
  data: T;
  eTag: string | null;
};

export type ApiRequestWithMetaResult<T> = {
  data: T;
  status: number;
  headers: Headers;
  eTag: string | null;
};

export type ApiRequestErrorResult = {
  ok: false;
  status: number;
  headers: Headers;
  eTag: string | null;
  errorBody: unknown;
  problemDetails: ValidationProblemDetails | undefined;
};

export type ApiRequestSuccessResult<T> = {
  ok: true;
  data: T;
  status: number;
  headers: Headers;
  eTag: string | null;
};

export type ApiRequestHandledResult<T> =
  | ApiRequestSuccessResult<T>
  | ApiRequestErrorResult;

function buildUrl(
  baseUrl: string,
  searchParams: SearchParamsOptions | undefined,
): string {
  if (!searchParams) {
    return baseUrl;
  }

  const url = new URL(baseUrl);
  buildSearchParams(searchParams).forEach((value, key) => {
    url.searchParams.set(key, value);
  });

  return url.toString();
}

function parseSchemaOrThrow<T>(
  data: unknown,
  schema: z.ZodType<T>,
  errorMessage: string,
): T {
  try {
    return schema.parse(data);
  } catch (err) {
    return logParsingErrorAndThrow(err, errorMessage, JSON.stringify(data));
  }
}

async function handleNonOkResponse(
  response: Response,
  responseETag: string | null,
  throwOnError: boolean,
  errorMessage: string,
): Promise<ApiRequestErrorResult | undefined> {
  if (throwOnError) {
    await logApiErrorAndThrow(response, errorMessage);
    return undefined;
  }

  let errorBody: unknown;

  try {
    errorBody = await response.json();
  } catch {
    errorBody = undefined;
  }

  return {
    ok: false,
    status: response.status,
    headers: response.headers,
    eTag: responseETag,
    errorBody,
    problemDetails: parseProblemDetails(errorBody),
  };
}

type ResponseBodyType = Response & {
  status?: number;
  headers?: Headers;
};

function hasNoResponseBody(responseBody: ResponseBodyType): boolean {
  if (responseBody.status === 204 || responseBody.status === 205) {
    return true;
  }

  const contentLength = responseBody.headers?.get("content-length");
  return contentLength === "0";
}

async function readResponseBody(
  response: Response,
  responseType: "json" | "text",
  errorMessage: string,
): Promise<unknown> {
  // 204/205 responses intentionally have no body.
  if (hasNoResponseBody(response)) {
    return undefined;
  }

  try {
    return responseType === "text"
      ? await response.text()
      : await response.json();
  } catch (error) {
    const unparsableBodyMessage =
      responseType === "text"
        ? "[unparsable text response]"
        : "[unparsable JSON response]";
    return logParsingErrorAndThrow(error, errorMessage, unparsableBodyMessage);
  }
}

function buildSuccessReturn<T>(
  data: T,
  response: Response,
  responseETag: string | null,
  options: {
    throwOnError: boolean;
    includeResponseMeta: boolean;
    includeResponseETag: boolean;
  },
):
  | T
  | ApiRequestWithETagResult<T>
  | ApiRequestWithMetaResult<T>
  | ApiRequestSuccessResult<T> {
  if (!options.throwOnError) {
    return {
      ok: true,
      data,
      status: response.status,
      headers: response.headers,
      eTag: responseETag,
    };
  }

  if (options.includeResponseMeta) {
    return {
      data,
      status: response.status,
      headers: response.headers,
      eTag: responseETag,
    };
  }

  if (options.includeResponseETag) {
    return {
      data,
      eTag: responseETag,
    };
  }

  return data;
}

export function apiRequest<T = unknown>(
  opts: ApiRequestOptions<T> & { throwOnError: false },
): Promise<ApiRequestHandledResult<T>>;
export function apiRequest<T = unknown>(
  opts: ApiRequestOptions<T> & { includeResponseMeta: true },
): Promise<ApiRequestWithMetaResult<T>>;
export function apiRequest<T = unknown>(
  opts: ApiRequestOptions<T> & { includeResponseETag: true },
): Promise<ApiRequestWithETagResult<T>>;
export function apiRequest<T = unknown>(opts: ApiRequestOptions<T>): Promise<T>;

export async function apiRequest<T = unknown>(
  opts: ApiRequestOptions<T>,
): Promise<
  | T
  | ApiRequestWithETagResult<T>
  | ApiRequestWithMetaResult<T>
  | ApiRequestHandledResult<T>
> {
  const {
    authSession,
    path,
    searchParams,
    method = "GET",
    body,
    eTag,
    headers: customHeaders,
    includeResponseETag = false,
    includeResponseMeta = false,
    throwOnError = true,
    schema,
    errorMessage,
    responseType = "json",
  } = opts;

  const url = buildUrl(`${serverConfig().KOMPLA_API_URL}${path}`, searchParams);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${authSession.accessToken}`,
    Accept: responseType === "text" ? "*/*" : "application/json",
    ...customHeaders,
  };

  let fetchBody: BodyInit | undefined;

  // If body is FormData, let fetch set the content-type boundary
  if (body instanceof FormData) {
    fetchBody = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(body) as BodyInit;
  }

  // If eTag is present, add it as header
  if (eTag) {
    headers["If-Match"] = eTag;
  }

  // Headers can carry bearer tokens, so API request request are only logged
  // if `LOG_LEVEL=debug` (which is not the case in production).
  logger.debug(
    {
      method,
      url,
      headers,
      body,
      eTag,
    },
    "Sending API request",
  );

  const response = await fetch(url, {
    method,
    headers,
    body: fetchBody,
  });

  const responseHeaders = (
    response as Response & {
      headers?: Headers;
    }
  ).headers;
  const responseETag = responseHeaders?.get("etag") ?? null;
  const resolvedErrorMessage = errorMessage ?? "API request failed.";

  if (!response.ok) {
    const nonOkResult = await handleNonOkResponse(
      response,
      responseETag,
      throwOnError,
      resolvedErrorMessage,
    );

    if (nonOkResult) {
      return nonOkResult;
    }
  }

  const responseBody = await readResponseBody(
    response,
    responseType,
    errorMessage ?? "Failed to read/parse the response as JSON.",
  );
  const parsedData = schema
    ? parseSchemaOrThrow(
        responseBody,
        schema,
        errorMessage ?? "Failed to parse Zod schema.",
      )
    : // If no validation schema was passed, we need to just trust the caller.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      (responseBody as T);

  return buildSuccessReturn(parsedData, response, responseETag, {
    throwOnError,
    includeResponseMeta,
    includeResponseETag,
  });
}

export default apiRequest;
