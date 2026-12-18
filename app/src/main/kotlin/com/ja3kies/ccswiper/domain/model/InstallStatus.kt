package com.klyro.ccmanager.domain.model

/**
 * Install status of a CC entry.
 *
 * UNKNOWN means "no source has confirmed anything": it must not be displayed
 * as installed or not installed.
 */
enum class InstallStatus {
    UNKNOWN,
    INSTALLED,
    NOT_INSTALLED
}
