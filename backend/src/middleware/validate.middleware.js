import { ZodError } from "zod";
import ApiError from "../utils/ApiError.js";

function formatIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || "request",
    message: issue.message
  }));
}

export default function validate(schemas) {
  return (req, _res, next) => {
    try {
      const validated = {
        body: req.body,
        query: req.query,
        params: req.params
      };

      for (const part of ["body", "query", "params"]) {
        if (schemas[part]) {
          validated[part] = schemas[part].parse(req[part]);
        }
      }

      req.validated = validated;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ApiError(400, "VALIDATION_ERROR", "Validation failed", formatIssues(error)));
        return;
      }
      next(error);
    }
  };
}
