using customBpaMonitor as service from '../../srv/service-bpa';
annotate service.LoadLogging with @(
    UI.FieldGroup #GeneratedGroup : {
        $Type : 'UI.FieldGroupType',
        Data : [
            {
                $Type : 'UI.DataField',
                Label : 'createdInDbAt',
                Value : createdInDbAt,
            },
            {
                $Type : 'UI.DataField',
                Label : 'loadtype',
                Value : loadtype,
            },
            {
                $Type : 'UI.DataField',
                Label : 'loadtypeDesc',
                Value : loadtypeDesc,
            },
            {
                $Type : 'UI.DataField',
                Label : 'intervalStartDateTime',
                Value : intervalStartDateTime,
            },
            {
                $Type : 'UI.DataField',
                Label : 'intervalEndDateTime',
                Value : intervalEndDateTime,
            },
            {
                $Type : 'UI.DataField',
                Label : 'loadCompletedEntry',
                Value : loadCompletedEntry,
            },
            {
                $Type : 'UI.DataField',
                Label : 'nrErrors',
                Value : nrErrors,
            },
            {
                $Type : 'UI.DataField',
                Label : 'maxRetries',
                Value : maxRetries,
            },
            {
                $Type : 'UI.DataField',
                Label : 'executionTime',
                Value : executionTime,
            },
            {
                $Type : 'UI.DataField',
                Label : 'logComment',
                Value : logComment,
            },
            {
                $Type : 'UI.DataField',
                Label : 'wfLevelsIncluded',
                Value : wfLevelsIncluded,
            },
        ],
    },
    UI.Facets : [
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'GeneratedFacet1',
            Label : 'General Information',
            Target : '@UI.FieldGroup#GeneratedGroup',
        },
    ],
    UI.LineItem : [
        {
            $Type : 'UI.DataField',
            Label : 'createdInDbAt',
            Value : createdInDbAt,
        },
        {
            $Type : 'UI.DataField',
            Label : 'loadtype',
            Value : loadtype,
        },
        {
            $Type : 'UI.DataField',
            Label : 'loadtypeDesc',
            Value : loadtypeDesc,
        },
        {
            $Type : 'UI.DataField',
            Label : 'intervalStartDateTime',
            Value : intervalStartDateTime,
        },
        {
            $Type : 'UI.DataField',
            Label : 'intervalEndDateTime',
            Value : intervalEndDateTime,
        },
    ],
);

