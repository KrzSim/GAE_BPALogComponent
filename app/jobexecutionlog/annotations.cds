using customBpaMonitor as service from '../../srv/service-bpa';
annotate service.LoadLogging with @(
    UI.FieldGroup #GeneratedGroup : {
        $Type : 'UI.FieldGroupType',
        Data : [
            {
                $Type : 'UI.DataField',
                Label : 'Log entry creation',
                Value : createdInDbAt,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Initial/Delta',
                Value : loadtype,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Load type',
                Value : loadtypeDesc,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Interval Start',
                Value : intervalStartDateTime,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Interval End',
                Value : intervalEndDateTime,
            },
            {
                $Type : 'UI.DataField',
                Label : 'loadCompletedEntry',
                Value : loadCompletedEntry,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Nr of errors',
                Value : nrErrors,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Max retries for a single API call',
                Value : maxRetries,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Execution time',
                Value : executionTime,
            },
            {
                $Type : 'UI.DataField',
                Label : 'Log comment',
                Value : logComment,
            },
            {
                $Type : 'UI.DataField',
                Label : 'WF levels included',
                Value : wfLevelsIncluded,
            },
        ],
    },
    UI.Facets : [
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'GeneratedFacet1',
            Label : 'Detailed Information',
            Target : '@UI.FieldGroup#GeneratedGroup',
        },
    ],
    UI.LineItem : [
        {
            $Type : 'UI.DataField',
            Label : 'Log entry creation',
            Value : createdInDbAt,
        },
        {
            $Type : 'UI.DataField',
            Label : 'Load type',
            Value : loadtypeDesc,
        },
        {
            $Type : 'UI.DataField',
            Label : 'Interval start',
            Value : intervalStartDateTime,
        },
        {
            $Type : 'UI.DataField',
            Label : 'Interval end',
            Value : intervalEndDateTime,
        },
        {
            $Type : 'UI.DataField',
            Label : 'Log comment',
            Value : logComment,
        },
        {
            $Type : 'UI.DataField',
            Label : 'Execution time',
            Value : executionTime,
        }        
    ],
);

