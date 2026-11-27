export interface paths {
    "/api/v1/battery/latest": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the latest measurement
         * @description No query parameters. Latest measurement includes invalid records; it never silently falls back to last_valid. Stale when age > 20 seconds. No cache.
         */
        get: operations["getLatestBattery"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/telemetry/records": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Discover original record identities and metadata
         * @description Fixed configured device only. Half-open [from,to), positive interval at most six hours. Includes boot,event,measurement rows, ordered by received_at,boot_id,sequence. Metadata and revision are read in one REPEATABLE READ READ ONLY snapshot. At most5000 rows, overflow422 range_too_dense without partial data. Source record JSON is not loaded.
         */
        get: operations["listTelemetryRecords"];
        put?: never;
        /**
         * Persist one source record; no collector implementation
         * @description Maximum 65536 bytes, JSON depth32. Source received_at is immutable, <=6 fractional digits and not future. Same identity and content returns200, conflict409. Only acknowledged after commit. Record object retained as semantic JSON.
         */
        post: operations["ingestRecord"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/telemetry/state": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Coherent snapshot for stream bootstrap or recovery */
        get: operations["getStreamState"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Bounded raw history with explicit missing-data intervals
         * @description UTC half-open interval, maximum6 hours, 5000 in-range measurements. Excess density422. Boundary neighbours support gap calculation, not returned as points. Coverage is observation coverage, not power availability or energy.
         */
        get: operations["getHistory"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/history/series": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Bounded history presets with prepared summaries and explicit pending intervals
         * @description One server-time snapshot for both metrics. 10m/1h use bounded raw data; longer ranges use prepared 5-minute/hour/day summaries, with at most two bounded partial five-minute raw edges. 3mo/1y subtract calendar months in Europe/Kyiv with end-of-month clamping. Pending preparation is not a measurement gap. Mean is sample-weighted; min/max preserve peaks. History preparation events use history.updated.v1 on the existing Mercure topic and an independent aggregate_revision. Optional set=overview|cells adds typed additional metrics: per-interval detail_status and compact summaries for aggregate ranges, and per-point values for raw ranges. Without set the response is unchanged.
         */
        get: operations["getHistorySeries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/configuration": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** configurationState */
        get: operations["configurationState"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/configuration/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** createConfigurationRequest */
        post: operations["createConfigurationRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/configuration/requests/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** claimConfigurationRequest */
        post: operations["claimConfigurationRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/configuration/snapshots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** listConfigurationSnapshots */
        get: operations["listConfigurationSnapshots"];
        put?: never;
        /** storeConfigurationSnapshot */
        post: operations["storeConfigurationSnapshot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/configuration/snapshots/{request_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** getConfigurationSnapshot */
        get: operations["getConfigurationSnapshot"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/history/measurements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Detailed original measurement history with explicit gaps
         * @description Half-open [from,to), positive interval at most six hours, at most5000 measurement rows. Reads revision, measurements and two coverage neighbours in one REPEATABLE READ READ ONLY snapshot. Neighbours affect coverage only and are not returned. Overflow422 range_too_dense; no truncation. Uses the existing gap rules; charts and aggregation are unchanged. Optional frame fragments are type/size checked by SQL before PHP transfer.
         */
        get: operations["getDetailedHistory"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/telemetry/records/{boot_id}/{sequence}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read one original source record or its bounded decoded projection
         * @description Fixed configured device, exact boot_id+sequence primary key. Default view=raw returns metadata+complete semantic record, preserving unknown properties and numeric digits. PostgreSQL checks the full JSON response is at most1048576 bytes before transferring it to PHP; oversize422 record_too_large, never truncation. view=decoded loads only bounded, type-checked fragments, never entire record/source_record JSON. Read-only AA counters support22/24-byte payloads. Malformed optional capture remains explicit unavailable and does not destroy valid base telemetry.
         */
        get: operations["getTelemetryRecord"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/energy/daily": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Registered energy per Europe/Kyiv calendar day
         * @description Every day of the range, oldest first. Energy and coverage come only from prepared summaries with detail, using the coverage support rule; nothing is credited across gaps. Small currents reported as zero are not registered.
         */
        get: operations["getDailyEnergy"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battery event log, newest first
         * @description Protection bit set/clear and charge/discharge switch transitions between adjacent valid measurements. Pauses and restarts are not events. Interpretation of protection signals is unconfirmed.
         */
        get: operations["listBatteryEvents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/catalog": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the fixed catalog of battery settings. */
        get: operations["getControlCatalog"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/state": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the device gate and observed readiness. */
        get: operations["getControlState"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Save a confirmed battery intent. */
        post: operations["createControlRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/requests/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Atomically claim one queued intent. */
        post: operations["claimControlRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/requests/{request_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the current request projection. */
        get: operations["getControlRequest"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/requests/{request_id}/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read ordered evidence without claim tokens. */
        get: operations["listControlReports"];
        put?: never;
        /** Store the next immutable evidence report. */
        post: operations["storeControlReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/requests/{request_id}/resolutions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Record a reviewed server-only closure. */
        post: operations["resolveControlRequest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/batches": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * controlBatch
         * @description Local extension for the web interface. The collector uses only the individual Control v1 requests.
         */
        get: operations["controlBatch"];
        put?: never;
        /**
         * createControlBatch
         * @description Local extension for the web interface. The collector uses only the individual Control v1 requests.
         */
        post: operations["createControlBatch"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/battery/control/batches/{batch_id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * cancelControlBatch
         * @description Local extension for the web interface. Stop unclaimed changes. An already claimed request keeps its original claim and report lifecycle.
         */
        post: operations["cancelControlBatch"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** @description Physical numeric output uses at most three fractional decimals. Nonzero values that would round to zero retain their value. Raw stored records and domain calculations are never rounded. */
        Battery: {
            voltage_v: number | null;
            /** @description Signed battery current in amperes: positive means charging, negative means discharging, exactly zero means no charging or discharging. Null means unavailable. */
            current_a: number | null;
            power_w: number | null;
            soc_percent: number | null;
            remaining_ah: number | null;
            reported_capacity_ah: number | null;
            cell_min_v: number | null;
            cell_max_v: number | null;
            cell_delta_mv: number | null;
            cells_v: number[] | null;
            temperatures_c: number[] | null;
            charge_mos_on: boolean | null;
            discharge_mos_on: boolean | null;
            protection_flags: number | null;
            cycles: number | null;
            /**
             * @description Reported current/capacity decoding scale; absent or malformed source extension is null.
             * @enum {number|null}
             */
            current_capacity_unit?: 0.01 | 0.1 | null;
            /** @description Raw BMS software-version byte, not ESP32 firmware. */
            firmware_raw?: number | null;
        };
        LastValid: {
            /** Format: date-time */
            received_at: string;
            battery: components["schemas"]["Battery"];
            jbd?: components["schemas"]["JbdDetails"] | null;
        };
        FreshLatest: {
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            boot_id: string;
            sequence: number;
            /** Format: date-time */
            received_at: string;
            measured_at: null;
            /** @constant */
            time_quality: "reception_only";
            /** Format: date-time */
            server_time: string;
            age_seconds: number;
            /** @enum {string} */
            data_source: "synthetic" | "device";
            ble_connected: boolean | null;
            last_valid: components["schemas"]["LastValid"] | null;
            /** @constant */
            state: "fresh";
            /** @constant */
            valid: true;
            /** @constant */
            stale: false;
            /**
             * @description For fresh valid measurements: charge when current_a > 0, discharge when current_a < 0, idle only when current_a = 0, unknown when current_a is unavailable. No deadband. The installation owner defines idle as mains / no charging; there is no independent mains-presence signal.
             * @enum {string}
             */
            mode: "charge" | "discharge" | "idle" | "unknown";
            battery: components["schemas"]["Battery"];
            reason: null;
            revision: number;
            jbd?: components["schemas"]["JbdDetails"] | null;
            /** Format: date-time */
            accepted_at?: string | null;
            uptime_ms?: number | null;
        };
        StaleLatest: {
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            boot_id: string;
            sequence: number;
            /** Format: date-time */
            received_at: string;
            measured_at: null;
            /** @constant */
            time_quality: "reception_only";
            /** Format: date-time */
            server_time: string;
            age_seconds: number;
            /** @enum {string} */
            data_source: "synthetic" | "device";
            ble_connected: boolean | null;
            last_valid: components["schemas"]["LastValid"] | null;
            /** @constant */
            state: "stale";
            /** @constant */
            valid: true;
            /** @constant */
            stale: true;
            /** @constant */
            mode: "unknown";
            battery: components["schemas"]["Battery"];
            /** @constant */
            reason: "data_stale";
            revision: number;
            jbd?: components["schemas"]["JbdDetails"] | null;
            /** Format: date-time */
            accepted_at?: string | null;
            uptime_ms?: number | null;
        };
        InvalidLatest: {
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            boot_id: string;
            sequence: number;
            /** Format: date-time */
            received_at: string;
            measured_at: null;
            /** @constant */
            time_quality: "reception_only";
            /** Format: date-time */
            server_time: string;
            age_seconds: number;
            /** @enum {string} */
            data_source: "synthetic" | "device";
            ble_connected: boolean | null;
            last_valid: components["schemas"]["LastValid"] | null;
            /** @constant */
            state: "invalid";
            /** @constant */
            valid: false;
            stale: boolean;
            /** @constant */
            mode: "unknown";
            battery: null;
            /** @constant */
            reason: "invalid_measurement";
            revision: number;
            jbd?: components["schemas"]["JbdDetails"] | null;
            /** Format: date-time */
            accepted_at?: string | null;
            uptime_ms?: number | null;
        };
        LatestResponse: components["schemas"]["FreshLatest"] | components["schemas"]["StaleLatest"] | components["schemas"]["InvalidLatest"];
        ErrorResponse: {
            error: {
                /** @enum {string} */
                code: "no_measurements_yet" | "invalid_parameters" | "database_unavailable" | "invalid_source_data" | "not_found" | "method_not_allowed" | "internal_error" | "invalid_payload" | "payload_too_large" | "unsupported_media_type" | "record_conflict" | "range_too_dense";
                message: string;
            };
        };
        IngestBattery: {
            voltage_v: number | null;
            /** @description Signed battery current in amperes: positive means charging, negative means discharging, exactly zero means no charging or discharging. Null means unavailable. */
            current_a: number | null;
            power_w: number | null;
            soc_percent: number | null;
            remaining_ah: number | null;
            reported_capacity_ah: number | null;
            cell_min_v: number | null;
            cell_max_v: number | null;
            cell_delta_mv: number | null;
            cells_v: number[] | null;
            temperatures_c: number[] | null;
            charge_mos_on: boolean | null;
            discharge_mos_on: boolean | null;
            protection_flags: number | null;
            cycles: number | null;
        };
        IngestRecord: {
            /** @constant */
            schema: 1;
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            boot_id: string;
            sequence: number;
            uptime_ms: number;
            /** Format: date-time */
            received_at: string;
            /** @enum {string} */
            kind: "measurement" | "boot" | "event";
            valid: boolean | null;
            record: Record<string, never>;
        } & (unknown & unknown & unknown);
        Receipt: {
            /** @enum {string} */
            status: "stored" | "duplicate";
            revision: number;
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            boot_id: string;
            sequence: number;
        };
        StreamState: {
            /** @constant */
            schema: 1;
            revision: number;
            /** Format: date-time */
            server_time: string;
            latest: components["schemas"]["LatestResponse"] | null;
            /** @constant */
            topic: "urn:bms:battery:sacred-sun-monitor-01";
            /** @constant */
            hub_url: "/.well-known/mercure";
        };
        TelemetryEvent: {
            /** @constant */
            schema: 1;
            revision: number;
            /** Format: date-time */
            server_time: string;
            latest: components["schemas"]["LatestResponse"] | null;
            /** @constant */
            history_changed: true;
        };
        HistoryPoint: {
            /** Format: date-time */
            received_at: string;
            boot_id: string;
            sequence: number;
            valid: boolean;
            /** @description Signed battery current in amperes: positive means charging, negative means discharging, exactly zero means no charging or discharging. Null means unavailable. */
            current_a: number | null;
            power_w: number | null;
            soc_percent: number | null;
            /** @description Present only in history series with set=overview. */
            voltage_v?: number | null;
            /** @description Present only in history series with set=overview. */
            temperatures_c?: number[] | null;
            /** @description Present only in history series with set=cells. */
            cells_v?: number[] | null;
            /** @description Present only in history series with set=cells. */
            cell_delta_mv?: number | null;
        };
        Gap: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
        };
        HistoryResponse: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            revision: number;
            points: components["schemas"]["HistoryPoint"][];
            gaps: components["schemas"]["Gap"][];
            observed_coverage_seconds: number;
            period_seconds: number;
        };
        /** @enum {string} */
        HistoryRange: "10m" | "1h" | "12h" | "24h" | "30d" | "3mo" | "1y";
        HistoryMetricSummary: {
            count: number;
            mean: number;
            min: number;
            max: number;
            observed_coverage_seconds: number;
            continuous: boolean;
            /** Format: date-time */
            first_at: string | null;
            /** Format: date-time */
            last_at: string | null;
            first_boot: string | null;
            last_boot: string | null;
        };
        HistoryBin: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            /** @enum {string} */
            status: "ready" | "pending";
            observed_coverage_seconds: number | null;
            power_w: components["schemas"]["HistoryMetricSummary"] | null;
            current_a: components["schemas"]["HistoryMetricSummary"] | null;
            /**
             * @description Present only with set=overview|cells. pending means the additional values are still being prepared; it is never an empty interval. A pending interval status implies pending detail.
             * @enum {string}
             */
            detail_status?: "ready" | "pending";
            /** @description Present only with set=overview|cells; null while detail_status is pending. */
            detail?: components["schemas"]["HistoryDetailContinuity"] | null;
            /** @description set=overview; null when pending or without values. */
            soc_percent?: components["schemas"]["HistoryCompactSummary"] | null;
            /** @description set=overview; null when pending or without values. */
            voltage_v?: components["schemas"]["HistoryCompactSummary"] | null;
            /** @description set=overview; one entry per sensor index up to the highest present index, null for an index without values. Null when pending. */
            temperatures_c?: (components["schemas"]["HistoryCompactSummary"] | null)[] | null;
            /** @description set=cells; one entry per cell index up to the highest present index, null for an index without values. Null when pending. */
            cells_v?: (components["schemas"]["HistoryCompactSummary"] | null)[] | null;
            /** @description set=cells; null when pending or without values. */
            cell_delta_mv?: components["schemas"]["HistoryCompactSummary"] | null;
        };
        RawHistorySeries: {
            /** @constant */
            kind: "raw";
            range: components["schemas"]["HistoryRange"];
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            period_seconds: number;
            source_revision: number;
            aggregate_revision: number;
            /** Format: date-time */
            prepared_at: string | null;
            /** @enum {string} */
            processing_status: "ready" | "pending";
            observed_coverage_seconds: number | null;
            prepared_coverage_seconds: number;
            /** @constant */
            resolution_seconds: 0;
            points: components["schemas"]["HistoryPoint"][];
            gaps: components["schemas"]["Gap"][];
        };
        AggregateHistorySeries: {
            /** @constant */
            kind: "aggregate";
            range: components["schemas"]["HistoryRange"];
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            period_seconds: number;
            source_revision: number;
            aggregate_revision: number;
            /** Format: date-time */
            prepared_at: string | null;
            /** @enum {string} */
            processing_status: "ready" | "pending";
            observed_coverage_seconds: number | null;
            prepared_coverage_seconds: number;
            /** @enum {integer} */
            resolution_seconds: 300 | 3600 | 21600 | 86400;
            bins: components["schemas"]["HistoryBin"][];
            /**
             * @description Present only with set=overview|cells: ready when every interval has detail.
             * @enum {string}
             */
            detail_processing_status?: "ready" | "pending";
            /** @description Present only with set=overview|cells: total duration of intervals whose detail is ready. */
            detail_prepared_coverage_seconds?: number;
        };
        HistorySeries: components["schemas"]["RawHistorySeries"] | components["schemas"]["AggregateHistorySeries"];
        HistoryUpdatedEvent: {
            /** @constant */
            schema: 1;
            aggregate_revision: number;
            /** Format: date-time */
            prepared_at: string;
        };
        JbdField: {
            code: string;
            label_uk: string;
            raw_hex: string;
            value: number | string | boolean | null;
            candidate_value: number | string | boolean | null;
            unit: string | null;
            /** @enum {string} */
            status: "verified" | "candidate" | "unsupported" | "raw" | "invalid";
            source: string;
            address: string | null;
        };
        JbdIssue: {
            code: string;
            message_uk: string;
            slot: string | null;
        };
        JbdDetails: {
            /** @enum {string} */
            data_status: "complete" | "partial" | "unavailable";
            fields: components["schemas"]["JbdField"][];
            issues: components["schemas"]["JbdIssue"][];
        };
        CaptureResult: {
            slot: string;
            /** @enum {string} */
            status: "verified" | "missing" | "timeout" | "error" | "unsupported" | "invalid" | "conflict";
            raw_hex: string | null;
        };
        ConfigurationDecoded: {
            /** @enum {string} */
            data_status: "complete" | "partial" | "unavailable";
            fields: components["schemas"]["JbdField"][];
            slots: components["schemas"]["CaptureResult"][];
            issues: components["schemas"]["JbdIssue"][];
        };
        ProfileSlot: {
            slot: string;
            command: number;
            start_register: number | null;
            register_count: number | null;
        };
        ConfigurationRequest: {
            /** Format: uuid */
            request_id: string;
            request_order: number;
            /** @enum {string} */
            state: "pending" | "running" | "completed" | "expired";
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            deadline_at: string;
            /** Format: date-time */
            claimed_at: string | null;
            /** @constant */
            profile_id: "configuration-v1";
        };
        ConfigurationCapture: {
            slot: string;
            request_hex: string;
            response_hex: string | null;
            /** @enum {string} */
            transport_status: "received" | "timeout" | "error";
            /** Format: date-time */
            received_at: string;
        };
        ConfigurationInput: {
            /** @constant */
            schema: 1;
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            /** Format: uuid */
            request_id: string;
            /** Format: uuid */
            claim_token: string;
            /** Format: date-time */
            capture_started_at: string;
            /** Format: date-time */
            capture_finished_at: string;
            /** Format: date-time */
            received_at: string;
            record: {
                captures: components["schemas"]["ConfigurationCapture"][];
            } & {
                [key: string]: unknown;
            };
        };
        ConfigurationCreate: {
            /** Format: uuid */
            request_id: string;
        };
        ConfigurationClaimInput: {
            /** Format: uuid */
            claim_token: string;
        };
        ConfigurationClaim: {
            request: components["schemas"]["ConfigurationRequest"];
            /** Format: uuid */
            claim_token: string;
            profile: components["schemas"]["ProfileSlot"][];
        };
        ConfigurationReceipt: {
            /** @enum {string} */
            status: "stored" | "duplicate";
            /** Format: uuid */
            request_id: string;
            revision: number;
        };
        ConfigurationUpdatedEvent: {
            configuration_revision: number;
            /** Format: date-time */
            server_time: string;
        };
        ConfigurationSnapshotMetadata: {
            /** Format: uuid */
            request_id: string;
            request_order: number;
            /** Format: date-time */
            capture_started_at: string;
            /** Format: date-time */
            capture_finished_at: string;
            /** Format: date-time */
            received_at: string;
            /** Format: date-time */
            accepted_at: string;
            /** @enum {string} */
            data_status: "complete" | "partial" | "unavailable";
        };
        ConfigurationSnapshot: {
            /** Format: uuid */
            request_id: string;
            request_order: number;
            /** Format: date-time */
            capture_started_at: string;
            /** Format: date-time */
            capture_finished_at: string;
            /** Format: date-time */
            received_at: string;
            /** Format: date-time */
            accepted_at: string;
            /** @enum {string} */
            data_status: "complete" | "partial" | "unavailable";
            decoded: components["schemas"]["ConfigurationDecoded"];
        };
        ConfigurationState: {
            revision: number;
            /** Format: date-time */
            server_time: string;
            request: components["schemas"]["ConfigurationRequest"] | null;
            latest: components["schemas"]["ConfigurationSnapshot"] | null;
            previous_complete: components["schemas"]["ConfigurationSnapshot"] | null;
        };
        ConfigurationSnapshotPage: {
            snapshots: components["schemas"]["ConfigurationSnapshotMetadata"][];
            next_before: string | null;
        };
        RecordMetadata: {
            /** @constant */
            device_id: "sacred-sun-monitor-01";
            boot_id: string;
            sequence: number;
            /** @enum {string} */
            kind: "boot" | "measurement" | "event";
            valid: boolean | null;
            /** Format: date-time */
            received_at: string;
            /** Format: date-time */
            accepted_at: string | null;
            uptime_ms: number | null;
        };
        RecordList: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            revision: number;
            records: components["schemas"]["RecordMetadata"][];
        };
        /** @description One original measurement with bounded optional protocol decoding. Original numeric precision is retained in storage. Physical numeric presentation follows Battery; invalid/missing optional frames do not replace a valid battery with zero. */
        DetailedMeasurement: {
            /** Format: date-time */
            received_at: string;
            boot_id: string;
            sequence: number;
            valid: boolean;
            battery: components["schemas"]["Battery"] | null;
            ble_connected: boolean | null;
            /** Format: date-time */
            accepted_at: string | null;
            uptime_ms: number | null;
            jbd: components["schemas"]["JbdDetails"] | null;
        };
        DetailedHistoryResponse: {
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            revision: number;
            points: components["schemas"]["DetailedMeasurement"][];
            gaps: components["schemas"]["Gap"][];
            observed_coverage_seconds: number;
            period_seconds: number;
        };
        /** @description measurement is populated for measurement rows only, including invalid rows. jbd contains a separately supplied record.jbd_capture (for example AA counters), if present. Dynamic 03/04 decoding belongs to measurement.jbd. Unknown record additions are available only through view=raw. */
        DecodedRecord: {
            metadata: components["schemas"]["RecordMetadata"];
            measurement: components["schemas"]["DetailedMeasurement"] | null;
            jbd: components["schemas"]["JbdDetails"] | null;
        };
        /** @description metadata describes the database observation. record is the complete original semantic source JSON, including unknown additions and original numeric digits. Returned directly from PostgreSQL JSON text without PHP decoding or presentation rounding. Original whitespace and property order are not retained. */
        RawRecord: {
            metadata: components["schemas"]["RecordMetadata"];
            record: {
                [key: string]: unknown;
            };
        };
        JbdErrorResponse: {
            error: {
                /** @enum {string} */
                code: "no_measurements_yet" | "invalid_parameters" | "database_unavailable" | "invalid_source_data" | "not_found" | "method_not_allowed" | "internal_error" | "invalid_payload" | "payload_too_large" | "unsupported_media_type" | "record_conflict" | "range_too_dense" | "active_request" | "unknown_request" | "claim_conflict" | "snapshot_conflict" | "record_too_large";
                message: string;
                /**
                 * Format: uuid
                 * @description Existing active configuration request when error.code is active_request.
                 */
                active_request?: string;
            };
        };
        /**
         * @description basic keeps the original response. overview adds soc_percent, voltage_v and temperatures_c; cells adds cells_v and cell_delta_mv.
         * @enum {string}
         */
        HistorySet: "basic" | "overview" | "cells";
        /** @description Sample-weighted summary of one additional metric inside one interval. Continuity is shared, see HistoryDetailContinuity. */
        HistoryCompactSummary: {
            count: number;
            mean: number;
            min: number;
            max: number;
        };
        /** @description Valid-measurement continuity shared by all additional metrics of one interval. */
        HistoryDetailContinuity: {
            count: number;
            observed_coverage_seconds: number;
            continuous: boolean;
            /** Format: date-time */
            first_at: string | null;
            /** Format: date-time */
            last_at: string | null;
            first_boot: string | null;
            last_boot: string | null;
        };
        /** @enum {string} */
        EnergyRange: "30d" | "3mo" | "1y";
        EnergyDay: {
            /**
             * Format: date
             * @description Europe/Kyiv calendar day.
             */
            date: string;
            /** @enum {integer} */
            day_seconds: 82800 | 86400 | 90000;
            /** @description Coverage of prepared intervals with detail only. */
            observed_coverage_seconds: number;
            /** @description Registered charging energy, Wh; null when observed coverage is zero. */
            charged_wh: number | null;
            /** @description Registered discharging energy, Wh; null when observed coverage is zero. */
            discharged_wh: number | null;
            /**
             * @description outside: the whole day precedes prepared history. ready: the whole day is prepared, unmarked and has detail. Otherwise partial; the current day is always partial.
             * @enum {string}
             */
            status: "ready" | "partial" | "outside";
        };
        EnergyDaily: {
            range: components["schemas"]["EnergyRange"];
            /** @constant */
            time_zone: "Europe/Kyiv";
            /** Format: date-time */
            as_of: string;
            /**
             * Format: date-time
             * @description Lower bound of verified prepared history; null before preparation starts.
             */
            prepared_from: string | null;
            days: components["schemas"]["EnergyDay"][];
        };
        BatteryEvent: {
            /**
             * Format: date-time
             * @description received_at of the second of two adjacent valid measurements.
             */
            occurred_at: string;
            boot_id: string;
            sequence: number;
            /** @enum {string} */
            kind: "protection_set" | "protection_cleared" | "charge_mos_off" | "charge_mos_on" | "discharge_mos_off" | "discharge_mos_on";
            /** @description Protection bit; null for charge/discharge switch events. */
            bit: number | null;
            /** @description Ukrainian signal name; bits 16-30 are named as unknown. */
            label: string;
            /**
             * @description important only for setting protection bits 0-11, 13, 14.
             * @enum {string}
             */
            severity: "important" | "info";
            /** @description More than 10 seconds between the two measurements; the moment inside the gap is unknown. */
            after_gap: boolean;
        };
        BatteryEventPage: {
            /** Format: date-time */
            as_of: string;
            /**
             * Format: date-time
             * @description Start of the latest important episode (no set of the same bit during the preceding 30 minutes) if it is not older than 7 days; otherwise null.
             */
            latest_important_at: string | null;
            events: components["schemas"]["BatteryEvent"][];
            /** @description Opaque cursor for the next older page. */
            next_before: string | null;
        };
        ControlUUID: string;
        ControlBoot: string;
        /** Format: date-time */
        ControlTime: string;
        /** @constant */
        ControlDevice: "sacred-sun-monitor-01";
        /** @constant */
        ControlCatalog: "jbd-0.3.1-fields-v1";
        ControlCollector: string;
        ControlHex: string;
        ControlMah: number;
        ControlSetSetting: {
            /** @constant */
            action: "set";
            /** @enum {unknown} */
            target: "setting/nominal_capacity" | "setting/cycle_capacity" | "setting/cell_full_voltage" | "setting/cell_empty_voltage" | "setting/bms_consumption" | "setting/production_date" | "setting/serial_number" | "setting/cycle_count" | "setting/charge_high_temperature" | "setting/charge_high_temperature_release" | "setting/charge_low_temperature" | "setting/charge_low_temperature_release" | "setting/discharge_high_temperature" | "setting/discharge_high_temperature_release" | "setting/discharge_low_temperature" | "setting/discharge_low_temperature_release" | "setting/pack_overvoltage" | "setting/pack_overvoltage_release" | "setting/pack_undervoltage" | "setting/pack_undervoltage_release" | "setting/cell_overvoltage" | "setting/cell_overvoltage_release" | "setting/cell_undervoltage" | "setting/cell_undervoltage_release" | "setting/charge_overcurrent" | "setting/discharge_overcurrent" | "setting/balance_start_voltage" | "setting/balance_start_difference" | "setting/sense_resistor" | "setting/functions" | "setting/temperature_sensors" | "setting/series_cell_count" | "setting/switch_timeout" | "setting/led_timeout" | "setting/soc_voltage_80" | "setting/soc_voltage_60" | "setting/soc_voltage_40" | "setting/soc_voltage_20" | "setting/hardware_cell_overvoltage" | "setting/hardware_cell_undervoltage" | "setting/hardware_overcurrent" | "setting/hardware_short_circuit" | "setting/hardware_voltage_delays" | "setting/short_circuit_release_delay" | "setting/charge_low_temperature_delay" | "setting/charge_high_temperature_delay" | "setting/discharge_low_temperature_delay" | "setting/discharge_high_temperature_delay" | "setting/pack_undervoltage_delay" | "setting/pack_overvoltage_delay" | "setting/cell_undervoltage_delay" | "setting/cell_overvoltage_delay" | "setting/charge_overcurrent_delay" | "setting/charge_overcurrent_release_delay" | "setting/discharge_overcurrent_delay" | "setting/discharge_overcurrent_release_delay" | "setting/manufacturer" | "setting/bms_code" | "setting/barcode" | "setting/gps_shutdown_voltage" | "setting/gps_shutdown_delay" | "setting/soc_voltage_90" | "setting/soc_voltage_70" | "setting/soc_voltage_50" | "setting/soc_voltage_30" | "setting/soc_voltage_10" | "setting/soc_voltage_100" | "setting/learned_capacity" | "setting/soc_correction_interval" | "setting/rated_voltage" | "setting/rated_current" | "setting/maximum_power" | "setting/rated_charge_voltage" | "setting/rated_discharge_current" | "setting/rated_charge_current" | "setting/rated_discharge_power" | "setting/minimum_current" | "setting/sleep_timeout" | "setting/battery_model" | "setting/unique_id" | "setting/hardware_name";
            /** @constant */
            encoding: "hex";
            expected: components["schemas"]["ControlHex"];
            value: components["schemas"]["ControlHex"];
        };
        ControlSetCapacity: {
            /** @constant */
            action: "set";
            /** @constant */
            target: "remaining_capacity";
            /** @constant */
            encoding: "mah";
            expected: components["schemas"]["ControlMah"];
            value: components["schemas"]["ControlMah"];
        };
        ControlAcknowledge: {
            /** @constant */
            action: "acknowledge";
            pending_operation_id: components["schemas"]["ControlUUID"];
        };
        ControlCommand: components["schemas"]["ControlSetSetting"] | components["schemas"]["ControlSetCapacity"] | components["schemas"]["ControlAcknowledge"];
        ControlIntent: {
            /** @constant */
            schema: 1;
            request_id: components["schemas"]["ControlUUID"];
            device_id: components["schemas"]["ControlDevice"];
            boot_id: components["schemas"]["ControlBoot"];
            catalog_id: components["schemas"]["ControlCatalog"];
            expires_at: components["schemas"]["ControlTime"];
            command: components["schemas"]["ControlCommand"];
        };
        ControlClaimInput: {
            /** @constant */
            schema: 1;
            device_id: components["schemas"]["ControlDevice"];
            collector_id: components["schemas"]["ControlCollector"];
            claim_token: components["schemas"]["ControlUUID"];
        };
        ControlUsbSetting: {
            /** @constant */
            control_schema: 1;
            /** @constant */
            type: "jbd_write";
            boot_id: components["schemas"]["ControlBoot"];
            operation_id: components["schemas"]["ControlUUID"];
            /** @enum {unknown} */
            field: "nominal_capacity" | "cycle_capacity" | "cell_full_voltage" | "cell_empty_voltage" | "bms_consumption" | "production_date" | "serial_number" | "cycle_count" | "charge_high_temperature" | "charge_high_temperature_release" | "charge_low_temperature" | "charge_low_temperature_release" | "discharge_high_temperature" | "discharge_high_temperature_release" | "discharge_low_temperature" | "discharge_low_temperature_release" | "pack_overvoltage" | "pack_overvoltage_release" | "pack_undervoltage" | "pack_undervoltage_release" | "cell_overvoltage" | "cell_overvoltage_release" | "cell_undervoltage" | "cell_undervoltage_release" | "charge_overcurrent" | "discharge_overcurrent" | "balance_start_voltage" | "balance_start_difference" | "sense_resistor" | "functions" | "temperature_sensors" | "series_cell_count" | "switch_timeout" | "led_timeout" | "soc_voltage_80" | "soc_voltage_60" | "soc_voltage_40" | "soc_voltage_20" | "hardware_cell_overvoltage" | "hardware_cell_undervoltage" | "hardware_overcurrent" | "hardware_short_circuit" | "hardware_voltage_delays" | "short_circuit_release_delay" | "charge_low_temperature_delay" | "charge_high_temperature_delay" | "discharge_low_temperature_delay" | "discharge_high_temperature_delay" | "pack_undervoltage_delay" | "pack_overvoltage_delay" | "cell_undervoltage_delay" | "cell_overvoltage_delay" | "charge_overcurrent_delay" | "charge_overcurrent_release_delay" | "discharge_overcurrent_delay" | "discharge_overcurrent_release_delay" | "manufacturer" | "bms_code" | "barcode" | "gps_shutdown_voltage" | "gps_shutdown_delay" | "soc_voltage_90" | "soc_voltage_70" | "soc_voltage_50" | "soc_voltage_30" | "soc_voltage_10" | "soc_voltage_100" | "learned_capacity" | "soc_correction_interval" | "rated_voltage" | "rated_current" | "maximum_power" | "rated_charge_voltage" | "rated_discharge_current" | "rated_charge_current" | "rated_discharge_power" | "minimum_current" | "sleep_timeout" | "battery_model" | "unique_id" | "hardware_name";
            write_sequence: number;
            expected_hex: components["schemas"]["ControlHex"];
            value_hex: components["schemas"]["ControlHex"];
        };
        ControlUsbCapacity: {
            /** @constant */
            control_schema: 1;
            /** @constant */
            type: "jbd_set_remaining_capacity";
            boot_id: components["schemas"]["ControlBoot"];
            operation_id: components["schemas"]["ControlUUID"];
            write_sequence: number;
            expected_mah: components["schemas"]["ControlMah"];
            value_mah: components["schemas"]["ControlMah"];
        };
        ControlUsbAcknowledge: {
            /** @constant */
            control_schema: 1;
            /** @constant */
            type: "jbd_write_acknowledge";
            boot_id: components["schemas"]["ControlBoot"];
            operation_id: components["schemas"]["ControlUUID"];
        };
        ControlUsbCommand: components["schemas"]["ControlUsbSetting"] | components["schemas"]["ControlUsbCapacity"] | components["schemas"]["ControlUsbAcknowledge"];
        ControlObservation: {
            received_at: components["schemas"]["ControlTime"];
            record: Record<string, never>;
        };
        ControlUsbRead: {
            /** @constant */
            control_schema: 1;
            /** @constant */
            type: "jbd_read";
            operation_id: components["schemas"]["ControlUUID"];
            /** @enum {unknown} */
            slot: "basic03" | "model05" | "chip00" | "fa_0_56" | "fa_56_48" | "fa_104_19" | "fa_158_26" | "protection_aa";
        };
        ControlReadObservation: {
            requested_at: components["schemas"]["ControlTime"];
            received_at: components["schemas"]["ControlTime"];
            boot_id: components["schemas"]["ControlBoot"];
            request: components["schemas"]["ControlUsbRead"];
            record: Record<string, never>;
        };
        ControlEvidence: {
            events: components["schemas"]["ControlObservation"][];
            reads: components["schemas"]["ControlReadObservation"][];
            measurements: components["schemas"]["ControlObservation"][];
        };
        /** @enum {unknown} */
        ControlDelivery: "unconfirmed" | "not_sent" | "possibly_sent" | "accepted" | "rejected";
        ControlOutcome: ("saved" | "unchanged" | "not_written" | "rejected" | "unknown" | "acknowledged") | null;
        ControlReason: string | null;
        ControlReport: {
            /** @constant */
            schema: 1;
            request_id: components["schemas"]["ControlUUID"];
            claim_token: components["schemas"]["ControlUUID"];
            report_no: number;
            recorded_at: components["schemas"]["ControlTime"];
            /** @enum {unknown} */
            phase: "preflight" | "dispatching" | "awaiting_result" | "reconciling" | "settled";
            delivery: components["schemas"]["ControlDelivery"];
            outcome: components["schemas"]["ControlOutcome"];
            reason: components["schemas"]["ControlReason"];
            usb_command: components["schemas"]["ControlUsbCommand"] | null;
            evidence: components["schemas"]["ControlEvidence"];
        } & (unknown & unknown);
        ControlResolution: {
            /** @constant */
            schema: 1;
            resolution_id: components["schemas"]["ControlUUID"];
            expected_revision: number;
            /** @constant */
            decision: "close_after_review";
            report_numbers: number[];
            note: string;
        };
        ControlReportReceipt: {
            /** @constant */
            schema: 1;
            /** @enum {unknown} */
            status: "stored" | "duplicate";
            request_id: components["schemas"]["ControlUUID"];
            report_no: number;
            revision: number;
        };
        ControlResolutionReceipt: {
            /** @constant */
            schema: 1;
            /** @enum {unknown} */
            status: "stored" | "duplicate";
            request_id: components["schemas"]["ControlUUID"];
            resolution_id: components["schemas"]["ControlUUID"];
            revision: number;
        };
        ControlResolutionView: {
            resolution: components["schemas"]["ControlResolution"];
            operator_id: string;
            resolved_at: components["schemas"]["ControlTime"];
        };
        ControlRequestView: {
            /** @constant */
            schema: 1;
            request: components["schemas"]["ControlIntent"];
            /** @enum {unknown} */
            status: "queued" | "claimed" | "dispatching" | "awaiting_result" | "review_required" | "finished" | "expired";
            delivery: components["schemas"]["ControlDelivery"];
            outcome: components["schemas"]["ControlOutcome"];
            reason: components["schemas"]["ControlReason"];
            review_resolution: components["schemas"]["ControlResolutionView"] | null;
            last_report_no: number;
            revision: number;
            created_at: components["schemas"]["ControlTime"];
            claimed_at: components["schemas"]["ControlTime"] | null;
            server_time: components["schemas"]["ControlTime"];
        };
        ControlCreateResponse: {
            /** @constant */
            schema: 1;
            /** @enum {unknown} */
            status: "created" | "duplicate";
            request_id: components["schemas"]["ControlUUID"];
            request: components["schemas"]["ControlRequestView"];
        };
        ControlClaimResponse: {
            /** @constant */
            schema: 1;
            claim_token: components["schemas"]["ControlUUID"];
            collector_id: components["schemas"]["ControlCollector"];
            request: components["schemas"]["ControlRequestView"];
        };
        ControlLatestSource: {
            boot_id: components["schemas"]["ControlBoot"];
            sequence: number;
            received_at: components["schemas"]["ControlTime"];
            valid: boolean;
            ble_connected: boolean | null;
            protection_flags: number | null;
            capabilities: Record<string, never>;
        };
        ControlStateResponse: {
            /** @constant */
            schema: 1;
            device_id: components["schemas"]["ControlDevice"];
            revision: number;
            server_time: components["schemas"]["ControlTime"];
            /** @enum {unknown} */
            gate: "clear" | "held" | "review_required";
            active_request_id: components["schemas"]["ControlUUID"] | null;
            recovery_request_id: components["schemas"]["ControlUUID"] | null;
            block_reasons: string[];
            latest_source: components["schemas"]["ControlLatestSource"] | null;
        };
        ControlReportView: {
            /** @constant */
            schema: 1;
            request_id: components["schemas"]["ControlUUID"];
            report_no: number;
            recorded_at: components["schemas"]["ControlTime"];
            /** @enum {unknown} */
            phase: "preflight" | "dispatching" | "awaiting_result" | "reconciling" | "settled";
            delivery: components["schemas"]["ControlDelivery"];
            outcome: components["schemas"]["ControlOutcome"];
            reason: components["schemas"]["ControlReason"];
            usb_command: components["schemas"]["ControlUsbCommand"] | null;
            evidence: components["schemas"]["ControlEvidence"];
        };
        ControlReportList: {
            items: components["schemas"]["ControlReportView"][];
            next_after: number | null;
        };
        ControlError: {
            error: {
                code: string;
                message: string;
                active_request_id?: components["schemas"]["ControlUUID"];
                expected_report_no?: number;
            };
        };
        ControlPolicy: {
            capacity_enabled: boolean;
            led_timeout_seconds: {
                min: number;
                max: number;
            } | null;
            settings?: {
                [key: string]: false | components["schemas"]["ControlWordLimits"];
            };
        };
        ControlCatalogResponse: {
            /** @constant */
            schema: 1;
            /** @constant */
            catalog_id: "jbd-0.3.1-fields-v1";
            /** @constant */
            usb_protocol: "bms-jbd-write-v1";
            /** @constant */
            source: "JBD_0_3_1_COLLECTOR_WRITE.md";
            fields: {
                target: string;
                usb_field: string;
                address: number;
                words: number;
                /** @enum {string} */
                format: "Word" | "Mask" | "Text" | "Bytes";
                read_slot: string;
                backend_field_code: string;
                hex_length: number;
                description: string;
                encoding_notes: string;
                hardware_evidence: string;
            }[];
            capacity: {
                /** @constant */
                target: "remaining_capacity";
                /** @constant */
                encoding: "mah";
                /** @constant */
                minimum: 0;
                /** @constant */
                maximum: 655350;
                /** @constant */
                multiple_of: 10;
                /** @constant */
                installation_maximum: 200000;
                /** @constant */
                required_capacity_unit: "0.01";
                /** @constant */
                hardware_evidence: "real_write_documented";
            };
            /** @constant */
            policy: "Encoding catalog only; operational allowlist and physical limits are separate. No field is enabled by this file.";
        };
        ControlWordLimits: {
            min: number;
            max: number;
        };
        ControlBatchChange: {
            target: string;
            expected: string;
            value: string;
        } | {
            /** @constant */
            target: "remaining_capacity";
            expected: number;
            value: number;
        };
        ControlBatchInput: {
            batch_id: string;
            catalog_id: string;
            boot_id: string;
            changes: components["schemas"]["ControlBatchChange"][];
        };
        ControlBatch: {
            batch_id: string;
            /** @enum {string} */
            state: "active" | "completed" | "stopped";
            saved: number;
            request_id: string | null;
            reason: string | null;
            changes: components["schemas"]["ControlBatchChange"][];
            actual_capacity_mah?: number | null;
            /** @description An already claimed step is still in progress after cancellation. */
            in_flight?: boolean;
        };
        ControlBatchResponse: {
            batch: components["schemas"]["ControlBatch"] | null;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getLatestBattery: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Latest measurement, including stale or invalid. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LatestResponse"];
                };
            };
            /** @description No measurements or unknown resource. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Method not allowed. */
            405: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown query parameters are rejected. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unexpected server failure. */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Database or source data unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    listTelemetryRecords: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful bounded read. Cache-Control: no-store. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RecordList"];
                };
            };
            /** @description Invalid parameters, range_too_dense, or record_too_large; no partial/truncated response. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable or malformed stored metadata. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    ingestRecord: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["IngestRecord"];
            };
        };
        responses: {
            /** @description HTTP 200: successful result */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Receipt"];
                };
            };
            /** @description HTTP 201: successful result */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Receipt"];
                };
            };
            /** @description HTTP 400: documented error */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 409: documented error */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 413: documented error */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 415: documented error */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 422: documented error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 500: documented error */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 503: documented error */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    getStreamState: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description HTTP 200: successful result */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StreamState"];
                };
            };
            /** @description HTTP 422: documented error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 500: documented error */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 503: documented error */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    getHistory: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description HTTP 200: successful result */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistoryResponse"];
                };
            };
            /** @description HTTP 422: documented error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 500: documented error */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 503: documented error */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    getHistorySeries: {
        parameters: {
            query: {
                range: components["schemas"]["HistoryRange"];
                set?: components["schemas"]["HistorySet"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Raw or aggregated history snapshot */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HistorySeries"];
                };
            };
            /** @description HTTP 422: documented error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 503: documented error */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    configurationState: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationState"];
                };
            };
            /** @description Invalid transport schema or parameters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    createConfigurationRequest: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfigurationCreate"];
            };
        };
        responses: {
            /** @description Retry of the same intent */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationRequest"];
                };
            };
            /** @description Created after durable commit */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationRequest"];
                };
            };
            /** @description Active request; error.active_request is its UUID */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Body exceeds 65536 bytes */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Use application/json */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Invalid transport schema or parameters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    claimConfigurationRequest: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfigurationClaimInput"];
            };
        };
        responses: {
            /** @description Token stays bound even after terminal state */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationClaim"];
                };
            };
            /** @description No pending request */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request body exceeds the size limit */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Unsupported media type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Invalid transport schema or parameters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    listConfigurationSnapshots: {
        parameters: {
            query?: {
                limit?: number;
                before?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationSnapshotPage"];
                };
            };
            /** @description Invalid transport schema or parameters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    storeConfigurationSnapshot: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfigurationInput"];
            };
        };
        responses: {
            /** @description Semantically identical retry */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationReceipt"];
                };
            };
            /** @description Stored after durable commit */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationReceipt"];
                };
            };
            /** @description Claim mismatch or changed snapshot */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Request body exceeds the size limit */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Unsupported media type */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Invalid transport schema or parameters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    getConfigurationSnapshot: {
        parameters: {
            query?: {
                view?: "raw" | "decoded";
            };
            header?: never;
            path: {
                request_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Decoded by default. raw returns the entire original semantic JSON envelope without presentation rounding. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConfigurationSnapshot"] | components["schemas"]["ConfigurationInput"];
                };
            };
            /** @description Configuration snapshot not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Invalid transport schema or parameters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    getDetailedHistory: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful bounded read. Cache-Control: no-store. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DetailedHistoryResponse"];
                };
            };
            /** @description Invalid parameters, range_too_dense, or record_too_large; no partial/truncated response. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Stored data cannot be interpreted safely or database unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    getTelemetryRecord: {
        parameters: {
            query?: {
                view?: "raw" | "decoded";
            };
            header?: never;
            path: {
                boot_id: string;
                sequence: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful bounded read. Cache-Control: no-store. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RawRecord"] | components["schemas"]["DecodedRecord"];
                };
            };
            /** @description No row with this identity for the configured device. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Invalid parameters, range_too_dense, or record_too_large; no partial/truncated response. */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
            /** @description Database unavailable or malformed required stored data. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JbdErrorResponse"];
                };
            };
        };
    };
    getDailyEnergy: {
        parameters: {
            query: {
                range: components["schemas"]["EnergyRange"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Daily registered energy */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EnergyDaily"];
                };
            };
            /** @description HTTP 422: documented error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 503: documented error */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    listBatteryEvents: {
        parameters: {
            query?: {
                limit?: number;
                before?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Event page */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BatteryEventPage"];
                };
            };
            /** @description HTTP 422: documented error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description HTTP 503: documented error */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    getControlCatalog: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlCatalogResponse"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    getControlState: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    /** @description Optional read-only UI policy metadata. Does not change the control state body. */
                    "BMS-Control-Policy"?: {
                        "application/json": components["schemas"]["ControlPolicy"];
                    };
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlStateResponse"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    createControlRequest: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ControlIntent"];
            };
        };
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlCreateResponse"];
                };
            };
            /** @description Committed */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlCreateResponse"];
                };
            };
            /** @description Control request could not be completed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed. If otherwise eligible, a new remaining_capacity request without a confirmed 0.01 Ah unit in the latest measurement is rejected with device_blocked. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    claimControlRequest: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ControlClaimInput"];
            };
        };
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlClaimResponse"];
                };
            };
            /** @description No claimable request. A first claim of remaining_capacity requires a confirmed 0.01 Ah unit in the latest measurement. If only the unit check fails, a single request stays queued and a batch stops with snapshot_unavailable. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Control request could not be completed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    getControlRequest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: components["schemas"]["ControlUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    /** @description Latest UTC time when the currently observed recovery evidence is eligible. Omitted when unavailable. */
                    "BMS-Control-Recovery-Until"?: components["schemas"]["ControlTime"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlRequestView"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    listControlReports: {
        parameters: {
            query?: {
                after?: number;
                limit?: number;
            };
            header?: never;
            path: {
                request_id: components["schemas"]["ControlUUID"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlReportList"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    storeControlReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: components["schemas"]["ControlUUID"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ControlReport"];
            };
        };
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlReportReceipt"];
                };
            };
            /** @description Committed */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlReportReceipt"];
                };
            };
            /** @description Control request could not be completed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    resolveControlRequest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                request_id: components["schemas"]["ControlUUID"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ControlResolution"];
            };
        };
        responses: {
            /** @description Read, duplicate or claimed */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlResolutionReceipt"];
                };
            };
            /** @description Committed */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlResolutionReceipt"];
                };
            };
            /** @description Control request could not be completed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control request could not be completed */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    controlBatch: {
        parameters: {
            query?: {
                batch_id?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Current or requested batch, if present */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlBatchResponse"];
                };
            };
            /** @description Invalid settings change */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    createControlBatch: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ControlBatchInput"];
            };
        };
        responses: {
            /** @description Previously stored batch */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlBatchResponse"];
                };
            };
            /** @description Stored batch */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlBatchResponse"];
                };
            };
            /** @description Invalid body */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Master password required */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Origin forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description State or identity conflict. If otherwise eligible, a new batch with remaining_capacity and no confirmed 0.01 Ah unit in the latest measurement is rejected with expected_mismatch. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Body exceeds limit */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Use JSON */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Invalid settings change */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Too many attempts */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
    cancelControlBatch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                batch_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Current batch after cancellation or an earlier terminal result */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlBatchResponse"];
                };
            };
            /** @description Master password required */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Origin forbidden */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Batch not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Invalid settings change */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Too many attempts */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
            /** @description Control unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ControlError"];
                };
            };
        };
    };
}
