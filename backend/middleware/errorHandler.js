function notFoundHandler(req, res) {
  return res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON payload",
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({
      message: "Invalid identifier format",
    });
  }

  if (err?.name === "ValidationError") {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({
      message: first?.message || "Validation failed",
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      message: "Duplicate record already exists",
    });
  }

  const status = err?.status || 500;
  if (status >= 500) {
    console.error("Unhandled server error:", err);
  }

  return res.status(status).json({
    message:
      status >= 500 ? "Internal server error" : err.message || "Request failed",
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
