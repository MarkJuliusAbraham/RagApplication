package com.example.rag.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

// Turns errors from any API controller into a JSON problem detail the frontend can show.
@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail handle(ResponseStatusException exception) {
        return ProblemDetail.forStatusAndDetail(exception.getStatusCode(), exception.getReason());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail validate(MethodArgumentNotValidException exception) {
        var field = exception.getBindingResult().getFieldErrors().getFirst();
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, field.getField() + ": " + field.getDefaultMessage());
    }
}
